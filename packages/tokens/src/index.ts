// The same values as tokens.css, for code that needs them (canvas drawing, charts, tests). Keep in step:
// test/tokens.test.ts fails if a value here differs from the stylesheet.
export const palette = {
  obsidian: "#101010",
  graphite: "#191919",
  carbon: "#242424",
  alloy: "#353535",
  ivory: "#ece6da",
  brass: "#b2a18a",
  operational: "#739480",
  critical: "#a65b50",
} as const;

/** Every custom property in tokens.css (`:root`, default media), by name without the leading `--`. */
export const tokens = {
  "bh-obsidian": palette.obsidian,
  "bh-graphite": palette.graphite,
  "bh-carbon": palette.carbon,
  "bh-alloy": palette.alloy,
  "bh-ivory": palette.ivory,
  "bh-brass": palette.brass,
  "bh-operational": palette.operational,
  "bh-critical": palette.critical,
  "bh-black": palette.obsidian,
  "bh-surface-0": palette.obsidian,
  "bh-surface-1": palette.graphite,
  "bh-surface-2": palette.carbon,
  "bh-surface-3": "#2c2c2c",
  "bh-surface-4": palette.alloy,
  "bh-scrim": "rgb(16 16 16 / 0.72)",
  "bh-line": "#262626",
  "bh-line-strong": palette.alloy,
  "bh-line-faint": "rgb(236 230 218 / 0.06)",
  "bh-text": palette.ivory,
  "bh-text-2": "#b7b1a6",
  "bh-text-3": "#8a857c",
  "bh-text-4": "#615d57",
  "bh-brass-strong": "#c8b9a3",
  "bh-brass-ink": "#15130f",
  "bh-brass-wash": "rgb(178 161 138 / 0.12)",
  "bh-brass-line": "rgb(178 161 138 / 0.5)",
  "bh-operational-text": "#9dbba8",
  "bh-operational-wash": "rgb(115 148 128 / 0.14)",
  "bh-critical-text": "#d39a90",
  "bh-critical-wash": "rgb(166 91 80 / 0.16)",
  "bh-font": '"Inter Variable", "Inter", system-ui, -apple-system, "Segoe UI", sans-serif',
  "bh-mono": '"IBM Plex Mono", ui-monospace, "SF Mono", Menlo, monospace',
  "bh-fs-micro": "10.5px",
  "bh-fs-xs": "11.5px",
  "bh-fs-sm": "12.5px",
  "bh-fs-md": "14px",
  "bh-fs-lg": "17px",
  "bh-fs-xl": "22px",
  "bh-tracking-caps": "0.14em",
  "bh-tracking-tight": "-0.015em",
  "bh-1": "4px",
  "bh-2": "8px",
  "bh-3": "12px",
  "bh-4": "16px",
  "bh-5": "20px",
  "bh-6": "24px",
  "bh-8": "32px",
  "bh-10": "40px",
  "bh-12": "48px",
  "bh-radius-sm": "2px",
  "bh-radius": "3px",
  "bh-radius-lg": "5px",
  "bh-shadow": "0 12px 32px rgb(0 0 0 / 0.45)",
  "bh-ease": "cubic-bezier(0.2, 0.7, 0.2, 1)",
  "bh-fast": "120ms",
  "bh-med": "220ms",
  "bh-slow": "360ms",
  "bh-bar-h": "48px",
  "bh-touch": "44px",
  "bh-control-h": "32px",
  "bh-nav-w": "224px",
  "bh-nav-w-collapsed": "52px",
  "bh-inspector-w": "368px",
  "bh-safe-top": "env(safe-area-inset-top, 0px)",
  "bh-safe-bottom": "env(safe-area-inset-bottom, 0px)",
  "bh-safe-left": "env(safe-area-inset-left, 0px)",
  "bh-safe-right": "env(safe-area-inset-right, 0px)",
} as const;

export type TokenName = keyof typeof tokens;
export const cssVar = (name: TokenName) => `var(--${name})`;

/** WCAG relative-luminance contrast ratio of two #rrggbb colours. */
export function contrast(a: string, b: string): number {
  const lum = (hex: string) => {
    const [r, g, bl] = [1, 3, 5].map((i) => {
      const c = parseInt(hex.slice(i, i + 2), 16) / 255;
      return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
    }) as [number, number, number];
    return 0.2126 * r + 0.7152 * g + 0.0722 * bl;
  };
  const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p) as [number, number];
  return (x + 0.05) / (y + 0.05);
}
