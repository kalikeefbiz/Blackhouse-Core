# Black House Industrial: the Core design system

Core's interface should read as professional studio software: an engineering instrument, not a dashboard of
cards. Reference quality: Linear, Zed, Raycast, Unreal's inspectors and viewports. Nothing is copied from them.

It starts from BH Lab's design system (`kalikeefbiz/BHLab` at `199e047`: `src/platform/tokens.css`,
`components.css`, `icons.ts`, `shell.ts`, `docs/DESIGN_SYSTEM.md`). The scale, spacing, type sizes, shape,
motion and component vocabulary are kept. The palette is replaced by the Black House Industrial palette.
BH Lab is not changed by this work; it moves over in its own later change (architecture record, "Two palettes").

## Packages

| Package | Holds |
| --- | --- |
| `@kalikeefbiz/bh-tokens` | `tokens.css` (custom properties) and `src/index.ts` (the same values in TypeScript). A test fails if the two differ. |
| `@kalikeefbiz/bh-ui` | `components.css`, the icon set, `el()`, `stateView()`, `tag()`, and the self-hosted fonts. Built only from tokens. |
| `@kalikeefbiz/bh-workspace` | The shell: bar, persistent navigation, resizable and collapsible panels, inspector, command palette, local preferences. |

## Principles

1. **Accents carry meaning.** Brass is the selection, focus and the one primary action in view. Operational and Critical are status only. Nothing decorative is coloured.
2. **Data, not cards.** Tables, lists and definition rows on matte surfaces with hairline borders. No card grids.
3. **Near-square geometry.** Radii 2, 3 and 5 px. No pills, gradients, glow, blur or fake HUD detail.
4. **Type.** Inter for the interface; IBM Plex Mono for measurements, code, paths, commits and diagnostics. Both self-hosted from npm (OFL); no third-party font requests.
5. **Honest states.** One state component for loading, empty, error and "Not available yet"; the last always names the milestone that builds the capability.
6. **Phone and desktop are different layouts.** Desktop: navigation, main and inspector columns, resizable and collapsible. Below 900 px: one column, navigation as a slide-over, the inspector folded into the main view. Touch targets are at least 44 px.

These are enforced where a machine can check them: `tests/unit/design-rules.test.ts` fails on a raw colour outside
`tokens.css`, a gradient, a blur or glow, or a radius above 5 px; `packages/tokens/test/tokens.test.ts` checks the
palette, the BH Lab scale and WCAG AA contrast for text, brass ink and the status text colours.

## The palette

| Token | Value | Role |
| --- | --- | --- |
| `--bh-obsidian` | `#101010` | Page and bar |
| `--bh-graphite` | `#191919` | Panels |
| `--bh-carbon` | `#242424` | Raised controls, inputs |
| `--bh-alloy` | `#353535` | Pressed, strong lines |
| `--bh-ivory` | `#ECE6DA` | Text |
| `--bh-brass` | `#B2A18A` | Selection, focus, the one primary action |
| `--bh-operational` | `#739480` | Status: working, active, resolved |
| `--bh-critical` | `#A65B50` | Status: failing, open defect |

## Where each token differs from BH Lab today

BH Lab values are from `kalikeefbiz/BHLab` `src/platform/tokens.css` at `199e047`. "Derived" means a step Core
needed that the Industrial palette does not name; each is chosen to keep BH Lab's role and WCAG contrast.

| Token | BH Lab | Core | Note |
| --- | --- | --- | --- |
| `--bh-black` | `#08080a` | `#101010` | Obsidian |
| `--bh-surface-0` | `#0d0e10` | `#101010` | Obsidian |
| `--bh-surface-1` | `#131417` | `#191919` | Graphite |
| `--bh-surface-2` | `#191b1f` | `#242424` | Carbon |
| `--bh-surface-3` | `#22252a` | `#2c2c2c` | Derived (between Carbon and Alloy) |
| `--bh-surface-4` | `#2c2f35` | `#353535` | Alloy |
| `--bh-scrim` | `rgb(8 8 10 / 0.72)` | `rgb(16 16 16 / 0.72)` | Obsidian at the same opacity |
| `--bh-glass` | `rgb(16 17 20 / 0.82)` | removed | No glassy chrome in Core |
| `--bh-line` | `#25272c` | `#262626` | Derived neutral |
| `--bh-line-strong` | `#34373e` | `#353535` | Alloy |
| `--bh-line-faint` | `rgb(236 230 218 / 0.06)` | same | Ivory at 6 % |
| `--bh-text` | `#ece6da` | `#ece6da` | Ivory (unchanged) |
| `--bh-text-2` | `#b4aea3` | `#b7b1a6` | Derived; ≥ 4.5:1 on every panel surface |
| `--bh-text-3` | `#7f7a71` | `#8a857c` | Derived; raised to keep 4.5:1 on Graphite |
| `--bh-text-4` | `#5b5750` | `#615d57` | Derived; decorative and disabled only |
| `--bh-brass` | `#b8925a` | `#b2a18a` | Brass |
| `--bh-brass-strong` | `#d4ae72` | `#c8b9a3` | Derived hover step |
| `--bh-brass-ink` | `#16110a` | `#15130f` | Derived; text on Brass |
| `--bh-brass-wash` | `rgb(184 146 90 / 0.12)` | `rgb(178 161 138 / 0.12)` | Brass at the same opacity |
| `--bh-brass-line` | `rgb(184 146 90 / 0.45)` | `rgb(178 161 138 / 0.5)` | Brass; opacity raised for visibility on the lighter surfaces |
| `--bh-ok` | `#86a57c` | renamed `--bh-operational`, `#739480` | Operational |
| `--bh-ok-wash` | `rgb(134 165 124 / 0.14)` | `--bh-operational-wash`, `rgb(115 148 128 / 0.14)` | |
| `--bh-high` | `#c4644f` | renamed `--bh-critical`, `#a65b50` | Critical |
| `--bh-high-wash` | `rgb(196 100 79 / 0.16)` | `--bh-critical-wash`, `rgb(166 91 80 / 0.16)` | |
| (none; BH Lab hard-codes `#e5a597` in components) | | `--bh-critical-text` `#d39a90` | Derived; readable Critical text (BH Lab used a raw value) |
| (none) | | `--bh-operational-text` `#9dbba8` | Derived; readable Operational text |
| `--bh-watch`, `--bh-watch-wash` | `#cfa24a` | removed | The Industrial palette has two status colours; "watch" has no colour in Core. Use a neutral tag. |
| `--bh-info` | `#8d96a4` | removed | Neutral information uses the text steps |
| `--bh-shadow` | `0 12px 32px rgb(0 0 0 / 0.45), 0 1px 0 rgb(255 255 255 / 0.03) inset` | `0 12px 32px rgb(0 0 0 / 0.45)` | Inset highlight removed |
| `--bh-fs-display` | `clamp(30px, 4.4vw, 52px)` | removed | No display type in Core yet |
| `--bh-rail-w` | `272px` | replaced by `--bh-nav-w` `224px` and `--bh-nav-w-collapsed` `52px` | Workspace navigation instead of a lab subject rail |
| `--bh-inspector-w` | `368px` | `368px` | Unchanged (resizable 280 to 560 px) |
| Type sizes, tracking, spacing, radii, motion, `--bh-bar-h`, `--bh-touch`, `--bh-control-h`, safe-area insets | | unchanged | |

Components keep BH Lab's names where the component exists there (`.bh-bar`, `.bh-mark`, `.bh-btn`, `.bh-field`,
`.bh-input`, `.bh-panel-h`, `.bh-section`, `.bh-prose`, `.bh-kv`, `.bh-note`, `.bh-readout`, `.bh-tag`, `.bh-dot`,
`.bh-list`, `.bh-state`, `.bh-progress`). Status modifiers are renamed with the tokens (`.ok` → `.operational`,
`.high` → `.critical`; `.watch` and `.info` are removed). New in Core: `.bh-table`, `.bh-quote`, the workspace
shell (`.bh-ws`, `.bh-nav`, `.bh-splitter`, `.bh-inspector`), the command palette (`.bh-palette`) and the
`unavailable` state. BH Lab's viewport, HUD, tool dock, verdict and gate components are not carried over; they
belong to the labs.

## Keyboard

| Keys | Does |
| --- | --- |
| Ctrl K (Cmd K) | Command palette; also the Commands button in the bar for touch |
| Ctrl B | Collapse or expand navigation |
| Ctrl . | Collapse or expand the inspector |
| ↑ ↓ Home End | Move through destinations, registry rows, results |
| ← → on a divider | Resize the panel (Shift for larger steps); Enter collapses it |
| Enter | Open the focused project or run the palette command |
| Esc | Close the palette or the slide-over navigation |

Panel sizes, collapsed panels and the last destination are saved in `localStorage` under `bh-core.workspace.v1`.
