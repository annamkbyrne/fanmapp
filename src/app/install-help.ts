// "Add Fanm to your home screen": the same steps on Me and in the welcome screen's "Get the app" sheet.
// Android (where the browser allows it) gets an Install button; iPhone gets the Share → Add to Home Screen steps.
import { canPrompt, isIOS, isIOSSafariBrowser, isStandalone, prompt } from "../pwa/install.ts";
import { h, icon } from "./dom.ts";
import { t } from "./i18n.ts";

export function installSteps(): Node[] {
  if (isStandalone()) return [h("p", null, t("me.install.installed"))];
  if (canPrompt()) {
    return [
      h("p", null, t("me.install.android.body")),
      h("button", { type: "button", class: "btn btn--primary", "data-testid": "install-prompt", onclick: () => void prompt() }, t("me.install.android.cta")),
    ];
  }
  if (isIOS()) {
    return [
      h("h3", { class: "card__title" }, t("me.install.ios.title")),
      h("ol", { class: "steps" }, h("li", null, t("me.install.ios.step1"), " ", icon("share", t("me.install.shareIcon.alt"))), h("li", null, t("me.install.ios.step2")), h("li", null, t("me.install.ios.step3"))),
      ...(isIOSSafariBrowser() ? [] : [h("p", { class: "hint" }, t("me.install.ios.note"))]),
    ];
  }
  return [h("p", null, t("me.install.android.fallback"))];
}

/** The welcome screen's "Get the app" sheet. Installing before signing in matters on iPhone,
 *  where the home-screen app keeps its own sign-in, separate from Safari. */
export function openInstallHelp(opener: HTMLElement | null): void {
  const dialog = h("dialog", { class: "sheet sheet--confirm glass glass--sheet", "aria-labelledby": "install-help-title", "data-testid": "install-sheet" });
  const done = h("button", { type: "button", class: "btn btn--secondary btn--block", "data-testid": "install-done", onclick: () => dialog.close() }, t("common.close"));
  dialog.append(
    h("span", { class: "sheet__grabber", "aria-hidden": "true" }),
    h(
      "div",
      { class: "sheet__body" },
      h("h2", { id: "install-help-title", class: "sheet__title" }, t("welcome.install.title")),
      h("p", null, t("welcome.install.body")),
      ...installSteps(),
      done,
    ),
  );
  dialog.addEventListener("close", () => {
    dialog.remove();
    if (opener?.isConnected) opener.focus();
  });
  document.body.appendChild(dialog);
  dialog.showModal();
  dialog.querySelector<HTMLElement>("h2")?.setAttribute("tabindex", "-1");
  dialog.querySelector<HTMLElement>("h2")?.focus();
}
