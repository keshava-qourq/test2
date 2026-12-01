// Formatting controls for the notes editor: bold, heading and lists only (AC-024).
// No image or file attachment control exists here, and none should be added — AC-026
// requires that no attachment option is offered at all.
//
// Kept separate from Notes.tsx so the set of supported formats, and how each one is
// read from and applied to the current selection, has one place to look and to test.

export type FormatKey = "bold" | "h3" | "ul" | "ol";

export type FormatState = Record<FormatKey, boolean>;

export const EMPTY_FORMAT_STATE: FormatState = { bold: false, h3: false, ul: false, ol: false };

export interface FormatControl {
  key: FormatKey;
  label: string;
  command: string;
  // Only the heading control needs a value, and it depends on whether the heading is
  // already applied (turn it off back to a paragraph, or on into an <h3>).
  value?: (on: boolean) => string;
}

// The complete, deliberately short list of formatting controls this editor offers.
// AC-026: there is no entry here for an image or a file attachment.
export const FORMAT_CONTROLS: FormatControl[] = [
  { key: "bold", label: "bold", command: "bold" },
  { key: "h3", label: "heading", command: "formatBlock", value: (on) => (on ? "<p>" : "<h3>") },
  { key: "ul", label: "bullets", command: "insertUnorderedList" },
  { key: "ol", label: "numbers", command: "insertOrderedList" },
];

// Reads which formats apply to the current selection, so the toolbar can show a
// control as pressed. Guarded because queryCommandState/Value throw when there is no
// selection inside an editable region.
export function readFormatState(): FormatState {
  try {
    const block = (document.queryCommandValue("formatBlock") || "").toLowerCase();
    return {
      bold: document.queryCommandState("bold"),
      ul: document.queryCommandState("insertUnorderedList"),
      ol: document.queryCommandState("insertOrderedList"),
      h3: block.indexOf("h3") !== -1,
    };
  } catch {
    return EMPTY_FORMAT_STATE;
  }
}

// Applies one formatting control to the current selection inside the given editor
// element. AC-024: the formatting then shows in the editor immediately, since the
// browser's own selection-formatting command does the work in place.
export function applyFormat(editor: HTMLElement, control: FormatControl, state: FormatState): void {
  editor.focus();
  try {
    const value = control.value ? control.value(state[control.key]) : undefined;
    document.execCommand(control.command, false, value);
  } catch {
    /* no-op: no active selection to format */
  }
}
