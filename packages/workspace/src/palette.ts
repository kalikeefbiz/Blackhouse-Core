// The command palette: Ctrl+K (Cmd+K on a Mac) or the bar's button on touch. Type to filter, arrow keys
// to move, Enter to run, Escape to close.
import { el, icon } from "@kalikeefbiz/bh-ui";

export interface Command {
  id: string;
  title: string;
  group: string;
  hint?: string;
  keywords?: string;
  run(): void;
}

/** Commands whose title, group or keywords contain every word of the query, in order of a title match first. */
export function filterCommands(commands: readonly Command[], query: string): Command[] {
  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  if (!words.length) return [...commands];
  const scored = commands
    .map((c) => {
      const title = c.title.toLowerCase();
      const hay = `${title} ${c.group.toLowerCase()} ${(c.keywords ?? "").toLowerCase()}`;
      if (!words.every((w) => hay.includes(w))) return null;
      const score = (title.startsWith(words[0]!) ? 0 : 1) + (words.every((w) => title.includes(w)) ? 0 : 1);
      return { c, score };
    })
    .filter((x): x is { c: Command; score: number } => x !== null);
  scored.sort((a, b) => a.score - b.score);
  return scored.map((s) => s.c);
}

export interface Palette {
  open(initial?: string): void;
  close(): void;
  readonly isOpen: boolean;
  element: HTMLElement;
}

export function createPalette(getCommands: () => Command[], extra?: (query: string) => Command[]): Palette {
  const input = el("input", { class: "bh-input", type: "text", placeholder: "Type a command or search…", "aria-label": "Command", role: "combobox", "aria-expanded": "true", "aria-controls": "bh-palette-list", autocomplete: "off", spellcheck: "false" });
  const list = el("ul", { class: "bh-palette-list", id: "bh-palette-list", role: "listbox", "aria-label": "Commands" });
  const dialog = el("div", { class: "bh-palette", role: "dialog", "aria-modal": "true", "aria-label": "Command palette", hidden: true },
    el("div", { class: "bh-palette-box" },
      el("div", { class: "bh-palette-input" }, icon("search"), input, el("kbd", { class: "bh-kbd" }, "Esc")),
      list));
  let items: Command[] = [];
  let active = 0;
  let restore: HTMLElement | null = null;

  const render = () => {
    const q = input.value;
    items = [...filterCommands(getCommands(), q), ...(extra?.(q) ?? [])];
    active = Math.min(active, Math.max(0, items.length - 1));
    list.replaceChildren(...(items.length ? items.map((c, i) => {
      const li = el("li", { role: "option", id: `bh-cmd-${i}`, "aria-selected": String(i === active) },
        el("span", { class: "g" }, c.group), el("span", { class: "t" }, c.title), c.hint ? el("span", { class: "h" }, c.hint) : null);
      li.addEventListener("pointerdown", (e) => { e.preventDefault(); active = i; runActive(); });
      return li;
    }) : [el("li", { class: "empty" }, "No matching command.")]));
    input.setAttribute("aria-activedescendant", items.length ? `bh-cmd-${active}` : "");
    list.querySelector('[aria-selected="true"]')?.scrollIntoView?.({ block: "nearest" });
  };
  const runActive = () => {
    const cmd = items[active];
    if (!cmd) return;
    palette.close();
    cmd.run();
  };
  input.addEventListener("input", () => { active = 0; render(); });
  input.addEventListener("keydown", (e) => {
    if (e.key === "ArrowDown") { e.preventDefault(); active = (active + 1) % Math.max(1, items.length); render(); }
    else if (e.key === "ArrowUp") { e.preventDefault(); active = (active - 1 + items.length) % Math.max(1, items.length); render(); }
    else if (e.key === "Enter") { e.preventDefault(); runActive(); }
    else if (e.key === "Escape") { e.preventDefault(); palette.close(); }
  });
  dialog.addEventListener("pointerdown", (e) => { if (e.target === dialog) palette.close(); });

  const palette: Palette = {
    element: dialog,
    get isOpen() { return !dialog.hidden; },
    open(initial = "") {
      restore = document.activeElement as HTMLElement | null;
      dialog.hidden = false;
      input.value = initial;
      active = 0;
      render();
      input.focus();
    },
    close() {
      if (dialog.hidden) return;
      dialog.hidden = true;
      restore?.focus?.();
    },
  };
  return palette;
}
