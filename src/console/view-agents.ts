// Agent Console (DEMO): the build team's agents, a chat per agent, and the proposal review step.
// Replies are labeled samples from /api/console/chat; Approve is a dry run. Chats stay in memory on this screen.
import { announce } from "../app/chrome.ts";
import { banner, errorState, fieldError, hideError, pageFooter, skeletonCards } from "../app/components.ts";
import type { View } from "../app/ctx.ts";
import { h, icon } from "../app/dom.ts";
import { t } from "../app/i18n.ts";
import { readSSE } from "../app/sse.ts";
import { approveProposal, getAgents, parseConsoleEvent, startChat, type AgentInfo, type Proposal } from "./console-client.ts";

export const MAX_MESSAGE = 1000;

type Turn = { who: "you" | "agent"; text: string; proposal?: Proposal; decision?: "approved" | "rejected" | "blocked" };
// Kept while the app is open, so leaving and coming back keeps the chat. Never saved to the phone.
const chats = new Map<string, Turn[]>();

function demoNotice(): HTMLElement {
  return h(
    "div",
    { class: "notice console-demo", role: "note", "data-testid": "console-demo" },
    icon("info"),
    h("p", null, h("strong", null, t("agents.demo.title"))),
    h("p", null, t("agents.demo.body")),
  );
}

function avatar(a: AgentInfo): HTMLElement {
  return h("span", { class: `agent-avatar agent-avatar--${a.model === "opus" ? "opus" : "sonnet"}`, "aria-hidden": "true" }, a.name.slice(0, 1));
}

export const viewAgents: View = (main, ctx) => {
  const h1 = h("h1", { class: "page-title", tabindex: "-1" }, t("agents.title"));
  const list = h("ul", { class: "card-list agent-list", "aria-busy": "true" }, ...skeletonCards(3).map((c) => h("li", null, c)));
  main.replaceChildren(
    h(
      "div",
      { class: "view" },
      banner(),
      h("p", { class: "kicker" }, t("agents.kicker")),
      h1,
      h("p", { class: "explainer" }, t("agents.intro")),
      demoNotice(),
      h(
        "section",
        { class: "card console-how", "aria-labelledby": "console-how-h" },
        h("h2", { id: "console-how-h", class: "section-title" }, t("agents.how.title")),
        h("ol", { class: "fix-list" }, h("li", { class: "fix" }, t("agents.how.1")), h("li", { class: "fix" }, t("agents.how.2")), h("li", { class: "fix" }, t("agents.how.3"))),
        h("p", { class: "hint" }, icon("lock"), " ", t("agents.how.rule")),
      ),
      h("h2", { class: "section-title" }, t("agents.list.title")),
      list,
      pageFooter(),
    ),
  );
  ctx.setTitle(t("title.agents"));
  ctx.ready(h1);

  const load = () => {
    getAgents().then(
      (agents) => {
        list.setAttribute("aria-busy", "false");
        list.replaceChildren(
          ...agents.map((a) =>
            h(
              "li",
              null,
              h(
                "a",
                { class: "card agent-card", href: `#/agents/${encodeURIComponent(a.id)}`, "data-focus-key": `agent-${a.id}`, "data-testid": `agent-${a.id}` },
                avatar(a),
                h(
                  "span",
                  { class: "agent-card__text" },
                  h("span", { class: "agent-card__name" }, a.name, a.id === "orchestrator" ? h("span", { class: "stage-tag" }, t("agents.start")) : null),
                  h("span", { class: "agent-card__job" }, a.job),
                  h("span", { class: "meta" }, t("agents.skills", { count: a.skills.length })),
                ),
                icon("chevron-right"),
              ),
            ),
          ),
        );
        ctx.restore();
      },
      () => list.replaceChildren(h("li", null, errorState({ title: t("agents.error.title"), body: t("agents.error.body"), onRetry: load }))),
    );
  };
  load();
};

function diffView(p: Proposal): HTMLElement {
  return h(
    "div",
    { class: "diff-files" },
    ...p.files.map((f, i) => {
      const check = p.checks[i]!;
      return h(
        "div",
        { class: "diff" },
        h(
          "p",
          { class: "diff__path" },
          h("code", null, f.path),
          h("span", { class: `path-tag ${check.ok ? "path-tag--ok" : "path-tag--blocked"}` }, icon(check.ok ? "check" : "x-circle"), check.ok ? t("proposal.allowed") : t("proposal.blocked")),
        ),
        check.ok ? null : h("p", { class: "diff__reason" }, check.reason),
        h(
          "div",
          { class: "diff__lines" },
          ...f.before.map((l) => h("div", { class: "diff__line diff__line--del" }, h("span", { class: "sr-only" }, t("proposal.removed")), "- ", l)),
          ...f.after.map((l) => h("div", { class: "diff__line diff__line--add" }, h("span", { class: "sr-only" }, t("proposal.added")), "+ ", l)),
        ),
      );
    }),
  );
}

export const viewAgent: View = (main, ctx) => {
  const id = ctx.route.name === "agent" ? ctx.route.id : "";
  const back = h("a", { class: "back-link", href: "#/agents", onclick: (e: Event) => { e.preventDefault(); ctx.goBack("#/agents"); } }, icon("chevron-left"), t("nav.back.agents"));
  const h1 = h("h1", { class: "page-title", tabindex: "-1" }, t("agents.title"));
  const body = h("div", { class: "agent-chat" });
  main.replaceChildren(h("div", { class: "view view--push" }, back, banner(), h1, body, pageFooter()));
  ctx.setTitle(t("title.agents"));
  ctx.ready(h1);

  let controller: AbortController | null = null;

  getAgents().then(
    (agents) => {
      const agent = agents.find((a) => a.id === id);
      if (!agent) {
        h1.textContent = t("agents.notFound.title");
        body.replaceChildren(h("p", null, t("agents.notFound.body")), h("a", { class: "btn btn--secondary", href: "#/agents" }, t("nav.back.agents")));
        return;
      }
      render(agent);
    },
    () => body.replaceChildren(errorState({ title: t("agents.error.title"), body: t("agents.error.body"), onRetry: () => ctx.navigate("#/agents") })),
  );

  function render(agent: AgentInfo) {
    h1.replaceChildren(agent.name);
    ctx.setTitle(t("title.agent", { name: agent.name }));
    const turns = chats.get(agent.id) ?? [];
    chats.set(agent.id, turns);

    const log = h("ol", { class: "chat", "aria-label": t("agent.chat.label.log", { name: agent.name }), "data-testid": "chat-log" });
    const empty = h("p", { class: "chat__empty" }, t("agent.chat.empty", { name: agent.name }));
    const textarea = h("textarea", { id: "chat-input", class: "textarea", rows: "3", maxlength: String(MAX_MESSAGE), "aria-describedby": "chat-hint chat-err", "data-testid": "chat-input" });
    const err = fieldError("chat-err");
    const sendBtn = h("button", { type: "button", class: "btn btn--primary", "data-testid": "chat-send" }, icon("send"), t("agent.chat.send"));
    const stopBtn = h("button", { type: "button", class: "btn btn--secondary", hidden: true }, t("agent.chat.stop"));
    const suggest = (key: string) => h("button", { type: "button", class: "chip", "data-testid": `suggest-${key}`, onclick: () => { textarea.value = t(`agent.chat.suggest.${key}`); void send(); } }, t(`agent.chat.suggest.${key}`));

    body.replaceChildren(
      h("div", { class: "agent-head" }, avatar(agent), h("p", { class: "agent-head__job" }, agent.job)),
      demoNotice(),
      h(
        "details",
        { class: "agent-skills" },
        h("summary", null, t("agents.skills", { count: agent.skills.length })),
        h("ul", { class: "chips" }, ...agent.skills.map((s) => h("li", null, h("code", null, s)))),
      ),
      h("h2", { class: "section-title" }, t("agent.chat.title")),
      empty,
      log,
      h(
        "div",
        { class: "chat__form" },
        h("p", { class: "label", id: "chat-suggest" }, t("agent.chat.suggest.title")),
        h("div", { class: "chips", role: "group", "aria-labelledby": "chat-suggest" }, suggest("plan"), suggest("change")),
        h("label", { class: "label", for: "chat-input" }, t("agent.chat.label")),
        textarea,
        h("p", { class: "hint", id: "chat-hint" }, t("agent.chat.hint")),
        err,
        h("div", { class: "row" }, sendBtn, stopBtn),
      ),
    );

    const paintTurn = (turn: Turn): HTMLElement => {
      const li = h("li", { class: `chat__turn chat__turn--${turn.who}` });
      const who = h("p", { class: "chat__who" }, turn.who === "you" ? t("agent.chat.you") : agent.name);
      const text = h("div", { class: "chat__text" });
      text.textContent = turn.text;
      li.append(who, text);
      if (turn.proposal) li.append(proposalCard(turn));
      return li;
    };

    function proposalCard(turn: Turn): HTMLElement {
      const p = turn.proposal!;
      const blocked = p.checks.some((c) => !c.ok);
      const status = h("p", { class: "proposal__status", role: "status" });
      const approve = h("button", { type: "button", class: "btn btn--primary btn--small", "data-testid": "proposal-approve" }, icon("check"), t("proposal.approve"));
      const reject = h("button", { type: "button", class: "btn btn--secondary btn--small", "data-testid": "proposal-reject" }, t("proposal.reject"));
      const actions = h("div", { class: "row" }, approve, reject);
      const settle = (d: Turn["decision"], msg: string) => {
        turn.decision = d;
        actions.hidden = true;
        status.textContent = msg;
      };
      if (blocked) {
        approve.setAttribute("aria-disabled", "true");
      }
      approve.addEventListener("click", async () => {
        if (approve.getAttribute("aria-disabled") === "true") {
          status.textContent = t("proposal.blockedNote");
          return;
        }
        approve.setAttribute("aria-disabled", "true");
        try {
          const r = await approveProposal((u, i) => fetch(u, i), { agent: agent.id, paths: p.files.map((f) => f.path) });
          if (r.ok) settle("approved", t("proposal.approved"));
          else if (r.code === "path_denied") settle("blocked", t("proposal.blockedNote"));
          else {
            approve.removeAttribute("aria-disabled");
            status.textContent = t(r.status === 429 ? "agent.chat.error.busy" : "agent.chat.error.generic");
          }
        } catch {
          approve.removeAttribute("aria-disabled");
          status.textContent = t("agent.chat.error.offline");
        }
        announce(status.textContent ?? "");
      });
      reject.addEventListener("click", () => {
        settle("rejected", t("proposal.rejected"));
        announce(t("proposal.rejected"));
      });
      const card = h(
        "section",
        { class: "proposal card", "aria-label": t("proposal.title"), "data-testid": "proposal" },
        h("p", { class: "kicker" }, t("proposal.sample")),
        h("h3", { class: "proposal__title" }, p.summary),
        diffView(p),
        blocked ? h("p", { class: "proposal__blocked" }, icon("lock"), " ", t("proposal.blockedNote")) : null,
        actions,
        status,
      );
      if (turn.decision) {
        actions.hidden = true;
        status.textContent = t(turn.decision === "approved" ? "proposal.approved" : turn.decision === "rejected" ? "proposal.rejected" : "proposal.blockedNote");
      }
      return card;
    }

    const paintAll = () => {
      log.replaceChildren(...turns.map(paintTurn));
      empty.hidden = turns.length > 0;
      log.hidden = turns.length === 0;
    };
    paintAll();

    const busy = (on: boolean) => {
      sendBtn.setAttribute("aria-disabled", String(on));
      stopBtn.hidden = !on;
      textarea.readOnly = on;
      log.setAttribute("aria-busy", String(on));
    };
    const showErr = (key: string) => {
      err.textContent = t(key);
      err.hidden = false;
      announce(t(key));
    };

    stopBtn.addEventListener("click", () => {
      controller?.abort();
      busy(false);
      sendBtn.focus();
    });

    async function send() {
      if (sendBtn.getAttribute("aria-disabled") === "true") return;
      const message = textarea.value.trim();
      hideError(err);
      textarea.removeAttribute("aria-invalid");
      if (!message || message.length > MAX_MESSAGE) {
        textarea.setAttribute("aria-invalid", "true");
        showErr(message ? "agent.chat.error.long" : "agent.chat.error.empty");
        textarea.focus();
        return;
      }
      if (navigator.onLine === false) return showErr("agent.chat.error.offline");
      turns.push({ who: "you", text: message });
      const reply: Turn = { who: "agent", text: "" };
      turns.push(reply);
      textarea.value = "";
      paintAll();
      const replyEl = log.lastElementChild as HTMLElement;
      const replyText = replyEl.querySelector<HTMLElement>(".chat__text")!;
      replyText.textContent = t("agent.chat.thinking");
      busy(true);
      controller = new AbortController();
      const signal = controller.signal;
      const fail = (key: string) => {
        if (!reply.text) turns.splice(turns.indexOf(reply), 1);
        paintAll();
        busy(false);
        showErr(key);
      };
      try {
        const started = await startChat((u, i) => fetch(u, i), { agent: agent.id, message }, signal);
        if (!started.ok) {
          return fail(started.status === 429 ? "agent.chat.error.busy" : started.code === "disabled" ? "agent.chat.error.resting" : "agent.chat.error.generic");
        }
        let failed = false;
        await readSSE(started.response, (frame) => {
          const ev = parseConsoleEvent(frame);
          if (!ev) return;
          if (ev.type === "delta") {
            reply.text += ev.text;
            replyText.textContent = reply.text;
          } else if (ev.type === "proposal") reply.proposal = ev.proposal;
          else if (ev.type === "error") failed = true;
        }, signal);
        if (signal.aborted) return;
        if (failed) return fail("agent.chat.error.generic");
        paintAll();
        busy(false);
        announce(t(reply.proposal ? "agent.chat.readyProposal" : "agent.chat.ready", { name: agent.name }));
        const card = log.lastElementChild?.querySelector<HTMLElement>(".proposal");
        card?.scrollIntoView({ block: "nearest" });
      } catch {
        if (signal.aborted) {
          paintAll();
          return;
        }
        fail("agent.chat.error.offline");
      }
    }
    sendBtn.addEventListener("click", () => void send());
  }

  return { destroy: () => controller?.abort() };
};
