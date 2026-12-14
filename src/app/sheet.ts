// Modal <dialog> sheets: the filter sheet, the edit-profile sheet and the delete confirmation.
// showModal() makes the rest of the page inert and Escape closes it. Focus returns to the opener.
import { h, icon } from "./dom.ts";
import { t } from "./i18n.ts";

export type SheetBody = {
  /** True when she has changed something. Dismissing then shows an inline "Discard changes?" row. */
  isDirty(): boolean;
  /** Runs on Save or Done. Return true to close, false to stay open (for example on a validation error). */
  submit(): boolean;
};

export type SheetOptions = {
  title: string;
  confirmLabel: string;
  opener: HTMLElement | null;
  build(body: HTMLElement): SheetBody;
};

function wire(dialog: HTMLDialogElement, opener: HTMLElement | null): void {
  dialog.addEventListener("close", () => {
    dialog.remove();
    if (opener && opener.isConnected) opener.focus();
  });
  document.body.appendChild(dialog);
  dialog.showModal();
}

export function openSheet(opts: SheetOptions): void {
  const titleId = "sheet-title";
  const body = h("div", { class: "sheet__body" });
  const parts = opts.build(body);
  const discardRow = h("div", { class: "sheet__discard", role: "group", "aria-labelledby": "discard-title" });
  discardRow.hidden = true;

  const dialog = h("dialog", { class: "sheet glass glass--sheet", "aria-labelledby": titleId });

  const keep = h("button", { type: "button", class: "btn btn--secondary" }, t("common.discard.keep"));
  const discard = h("button", { type: "button", class: "btn btn--danger" }, t("common.discard.confirm"));
  discardRow.append(h("p", { id: "discard-title", class: "sheet__discard-title" }, t("common.discard.title")), keep, discard);

  let before: HTMLElement | null = null; // what had focus when the discard row opened
  const requestClose = () => {
    if (parts.isDirty()) {
      if (discardRow.hidden) before = document.activeElement instanceof HTMLElement ? document.activeElement : null;
      discardRow.hidden = false;
      keep.focus(); // Keep editing is the default
    } else dialog.close();
  };
  keep.addEventListener("click", () => {
    discardRow.hidden = true;
    // The focused button just disappeared: put focus back where she was editing.
    (before && before.isConnected && before !== keep ? before : cancel).focus();
  });
  discard.addEventListener("click", () => dialog.close());

  // The title has the top to itself; the two actions are full-width buttons at the bottom, kept in view
  // while she scrolls a long form (a header row of Cancel | title | Send wrapped letter by letter on phones).
  const cancel = h("button", { type: "button", class: "btn btn--secondary btn--block", onclick: requestClose }, t("common.cancel"));
  const save = h("button", { type: "button", class: "btn btn--primary btn--block sheet__confirm", onclick: () => { if (parts.submit()) dialog.close(); } }, opts.confirmLabel);

  dialog.append(
    h("span", { class: "sheet__grabber", "aria-hidden": "true" }),
    h("div", { class: "sheet__header" }, h("h2", { id: titleId, class: "sheet__title" }, opts.title)),
    body,
    discardRow,
    h("div", { class: "sheet__actions" }, save, cancel),
  );
  // Escape (and the Android back gesture) go through the same dirty check.
  dialog.addEventListener("cancel", (e) => {
    e.preventDefault();
    requestClose();
  });
  wire(dialog, opts.opener);
}

/** The delete confirmation. Cancel has the default focus. */
export function openConfirm(opts: {
  title: string;
  body: string;
  confirmLabel: string;
  opener: HTMLElement | null;
  onConfirm(): void;
}): void {
  const dialog = h("dialog", { class: "sheet sheet--confirm glass glass--sheet", "aria-labelledby": "confirm-title", "aria-describedby": "confirm-body" });
  const cancel = h("button", { type: "button", class: "btn btn--secondary", autofocus: true, onclick: () => dialog.close() }, t("common.cancel"));
  const confirm = h(
    "button",
    {
      type: "button",
      class: "btn btn--danger",
      onclick: () => {
        dialog.close();
        opts.onConfirm();
      },
    },
    icon("trash"),
    opts.confirmLabel,
  );
  dialog.append(
    h("span", { class: "sheet__grabber", "aria-hidden": "true" }),
    h("div", { class: "sheet__body" }, h("h2", { id: "confirm-title", class: "sheet__title" }, opts.title), h("p", { id: "confirm-body" }, opts.body), h("div", { class: "stack" }, cancel, confirm)),
  );
  wire(dialog, opts.opener);
  cancel.focus();
}
