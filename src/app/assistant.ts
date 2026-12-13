// The funding assistant on a listing page. A small state machine:
// idle -> streaming -> done | stopped | error | limit.
// Streamed text is rendered with textContent only and is never in a live region.
import type { Listing, Profile } from "../shared/types.ts";
import { announce } from "./chrome.ts";
import { hideError, isHttps } from "./components.ts";
import { startAssistant, parseAssistantEvent } from "./assistant-client.ts";
import { h, nextId } from "./dom.ts";
import { assistantError } from "./errors.ts";
import { hasKey, t } from "./i18n.ts";
import { readSSE } from "./sse.ts";

export type AssistantState = "idle" | "streaming" | "done" | "stopped" | "error" | "limit";

/** Splits text on blank lines into paragraphs and updates existing <p> elements in place. */
export function renderParagraphs(container: HTMLElement, text: string): void {
  const parts = text.split(/\n{2,}/);
  while (container.children.length > parts.length) container.lastElementChild?.remove();
  parts.forEach((part, i) => {
    let p = container.children[i] as HTMLElement | undefined;
    if (!p) {
      p = h("p", { class: "answer__p" });
      container.appendChild(p);
    }
    if (p.textContent !== part) p.textContent = part; // textContent: never HTML
  });
}

/** The first microcopy key that exists, so a renamed string never breaks the screen. */
function firstKey(...keys: string[]): string | null {
  return keys.find((k) => hasKey(k)) ?? null;
}

export function mountAssistant(root: HTMLElement, opts: { listing: Listing; profile: Profile | null; deviceId: () => string }): { destroy(): void } {
  const { listing } = opts;
  const titleId = nextId("as-title");
  root.setAttribute("aria-labelledby", titleId);
  const heading = h("h2", { id: titleId, class: "section-title" }, t("assistant.title"));
  root.replaceChildren(heading);

  if (!opts.profile) {
    root.append(h("p", null, t("assistant.noProfile.body")), h("a", { class: "btn btn--primary", href: "#/onboarding" }, t("assistant.noProfile.cta")));
    return { destroy() {} };
  }
  const profile = opts.profile;

  const qId = nextId("q");
  const hintId = nextId("q-hint");
  const privacyId = nextId("q-privacy");
  const errId = nextId("q-err");
  const aiNoteKey = firstKey("assistant.staticNote");

  const quotaLine = h("p", { class: "quota" }, t("assistant.quota.intro"));
  const textarea = h("textarea", { id: qId, class: "textarea", maxlength: "500", rows: "3", "aria-describedby": `${hintId} ${privacyId} ${errId}`, "data-testid": "assistant-input" });
  const counter = h("span", { class: "counter", "aria-hidden": "true" }, t("assistant.charCount", { count: 0 }));
  const error = h("p", { id: errId, class: "field-error" });
  error.hidden = true;
  const askBtn = h("button", { type: "button", class: "btn btn--primary", "data-testid": "assistant-ask" }, t("assistant.ask"));
  const stopBtn = h("button", { type: "button", class: "btn btn--secondary", "data-testid": "assistant-stop" }, t("assistant.stop"));
  stopBtn.hidden = true;

  const form = h(
    "div",
    { class: "assistant__form" },
    aiNoteKey ? h("p", { class: "ai-note" }, t(aiNoteKey)) : null,
    h("label", { for: qId, class: "label" }, t("assistant.label")),
    textarea,
    h("div", { class: "row row--between" }, h("span", { id: hintId, class: "hint" }, t("assistant.hint")), counter),
    h("p", { id: privacyId, class: "hint" }, t("assistant.privacy")),
    h("div", { class: "row" }, askBtn, stopBtn),
    error,
  );

  // ---- answer area (a region, not a live region) ----
  const answerHeadId = nextId("answer-h");
  const answerBody = h("div", { class: "answer__body" });
  const streaming = h("p", { class: "answer__streaming" }, t("assistant.streaming"));
  const partial = h("p", { class: "answer__partial" }, t("assistant.error.partial"));
  partial.hidden = true;
  const disclaimer = h("p", { class: "disclaimer" }, t("assistant.disclaimer"));
  const sourceLink = isHttps(listing.sourceUrl)
    ? h("a", { class: "btn btn--secondary", href: listing.sourceUrl, target: "_blank", rel: "noopener noreferrer", "aria-label": t("listing.source.label", { name: listing.name }) }, t("listing.source.cta"))
    : null;
  const afterAnswer = h("div", { class: "answer__after" }, disclaimer, sourceLink);
  afterAnswer.hidden = true;
  const answer = h("div", { id: "answer", class: "answer card", role: "region", "aria-labelledby": answerHeadId, "aria-busy": "false", "data-testid": "assistant-answer" }, h("h3", { id: answerHeadId, class: "answer__label" }, t("assistant.answer.label")), streaming, answerBody, partial, afterAnswer);
  answer.hidden = true;
  streaming.hidden = true;

  // ---- limit block ----
  const limitHead = h("h3", { class: "section-title", tabindex: "-1" }, t("assistant.limit.title"));
  const limit = h("div", { class: "card state" }, limitHead, h("p", null, t("assistant.limit.body")), sourceLink ? sourceLink.cloneNode(true) : null, h("a", { class: "btn btn--secondary", href: "#/learn" }, t("nav.learn")));
  limit.hidden = true;

  root.append(quotaLine, form, answer, limit);

  let state: AssistantState = "idle";
  let text = "";
  let controller: AbortController | null = null;
  let leaving = false;

  const setState = (s: AssistantState) => {
    state = s;
    const streamingNow = s === "streaming";
    answer.setAttribute("aria-busy", String(streamingNow));
    textarea.readOnly = streamingNow;
    askBtn.setAttribute("aria-disabled", String(streamingNow));
    stopBtn.hidden = !streamingNow;
    streaming.hidden = !streamingNow;
  };

  const showError = (message: string) => {
    error.textContent = message;
    error.hidden = false;
  };

  const showLimit = () => {
    setState("limit");
    form.hidden = true;
    quotaLine.hidden = true;
    if (!text) answer.hidden = true;
    limit.hidden = false;
    limitHead.focus();
  };

  const finishText = () => {
    // The disclaimer sits under every state that has answer text on screen.
    afterAnswer.hidden = text === "";
  };

  const fail = (info: { status?: number; code?: string | null; offline?: boolean }) => {
    const e = assistantError(info);
    if (e.kind === "limit") {
      announce(t("assistant.limit.title"));
      finishText();
      showLimit();
      return;
    }
    setState("error");
    const msg = t(e.key);
    showError(msg);
    // Only her own input can be "invalid": not a busy or offline service.
    if (e.key === "assistant.error.badRequest") textarea.setAttribute("aria-invalid", "true");
    if (text) {
      partial.hidden = false;
      finishText();
    } else answer.hidden = true;
    if (e.key === "assistant.error.unknownListing") error.append(" ", h("a", { href: "#/funding" }, t("nav.back.funding")));
    announce(msg);
    askBtn.focus();
  };

  async function ask() {
    if (state === "streaming") return;
    const question = textarea.value.trim();
    hideError(error);
    textarea.removeAttribute("aria-invalid");
    if (!question) {
      showError(t("assistant.error.empty"));
      textarea.setAttribute("aria-invalid", "true");
      textarea.focus();
      return;
    }
    text = "";
    answerBody.replaceChildren();
    partial.hidden = true;
    afterAnswer.hidden = true;
    answer.hidden = false;
    setState("streaming");
    stopBtn.focus();
    if (navigator.onLine === false) return fail({ offline: true });

    controller = new AbortController();
    const signal = controller.signal;
    let finished: "done" | "error" | null = null;
    try {
      const started = await startAssistant((url, init) => fetch(url, init), { listingId: listing.id, question, profile, deviceId: opts.deviceId() }, signal);
      if (!started.ok) return fail({ status: started.status, code: started.code });
      let remaining: number | null = null;
      let streamError: { code: string } | null = null;
      await readSSE(started.response, (frame) => {
        const ev = parseAssistantEvent(frame);
        if (!ev) return;
        if (ev.type === "delta") {
          text += ev.text;
          streaming.hidden = true;
          renderParagraphs(answerBody, text);
        } else if (ev.type === "done") {
          finished = "done";
          remaining = ev.remaining;
        } else {
          finished = "error";
          streamError = { code: ev.code };
        }
      }, signal);
      if (signal.aborted) return; // Stop handled its own state
      if (finished === "done") {
        setState("done");
        finishText();
        askBtn.textContent = t("assistant.askAnother");
        const quota = remaining === null ? "" : t("assistant.quota.remaining", { count: remaining });
        if (remaining !== null) quotaLine.textContent = quota;
        announce(quota ? `${t("assistant.ready")}. ${quota}` : t("assistant.ready")); // once, never the token stream
        if (remaining === 0) showLimit();
        else askBtn.focus();
      } else if (finished === "error" && streamError) {
        fail({ code: (streamError as { code: string }).code });
      } else {
        fail({ code: "unavailable" }); // the stream closed with no done or error event
      }
    } catch (err) {
      if (signal.aborted || leaving) return;
      void err;
      fail({ offline: true }); // fetch threw: no connection
    } finally {
      controller = null;
    }
  }

  askBtn.addEventListener("click", () => {
    if (askBtn.getAttribute("aria-disabled") === "true") return;
    void ask();
  });
  // Browsers scroll only the caret of a focused text box into view, so its lower part can sit
  // under the fixed tab bar. Bring the whole box above it (scroll-padding applies). WCAG 2.4.11.
  textarea.addEventListener("focus", () => {
    requestAnimationFrame(() => textarea.scrollIntoView({ block: "nearest" }));
  });
  textarea.addEventListener("input", () => {
    counter.textContent = t("assistant.charCount", { count: textarea.value.length });
  });
  stopBtn.addEventListener("click", () => {
    if (state !== "streaming") return;
    controller?.abort();
    setState("stopped");
    finishText();
    announce(t("assistant.stopped"));
    askBtn.focus();
  });

  return {
    destroy() {
      leaving = true;
      controller?.abort(); // leaving the page cancels the request
    },
  };
}
