import { expect, test, type Page } from "@playwright/test";

async function open(page: Page, hash: string, ready: string) {
  await page.goto(`./${hash}`);
  await expect(page.getByText(ready, { exact: false }).first()).toBeVisible();
  await page.evaluate(() => document.fonts.ready);
  // Keep the mouse off the tables so no hover state is captured.
  await page.mouse.move(0, 0);
}

const SCREENS = [
  { name: "studio-registry", hash: "#/studio", ready: "Project registry (3)" },
  { name: "project-inspect", hash: "#/studio/projects/harbor-run", ready: "Precedence overrides (1)" },
  { name: "knowledge-search", hash: "#/knowledge?q=tide%20clock", ready: "Tide and water" },
  { name: "not-available", hash: "#/world-engine", ready: "World Engine is built in Core M3" },
  { name: "quality-ledger", hash: "#/quality", ready: "Engineering ledger" },
];

test.describe("reference screens", () => {
  for (const s of SCREENS) {
    test(s.name, async ({ page }) => {
      await open(page, s.hash, s.ready);
      await expect(page).toHaveScreenshot(`${s.name}.png`);
    });
  }

  test("command-palette", async ({ page, isMobile }) => {
    await open(page, "#/studio", "Project registry");
    if (isMobile) await page.getByRole("button", { name: "Open command palette" }).tap();
    else await page.keyboard.press("Control+K");
    await page.getByRole("combobox", { name: "Command" }).fill("know");
    await expect(page.getByRole("option").first()).toContainText("Knowledge");
    await expect(page).toHaveScreenshot("command-palette.png");
  });
});

test.describe("behaviour", () => {
  test("fixture banner says no records are shown", async ({ page }) => {
    await open(page, "#/studio", "Project registry");
    await expect(page.getByRole("note")).toHaveText("Reference screens: fixture data only. Nothing here is a Black House record.");
  });

  test("phone width is a single column with slide-over navigation", async ({ page, isMobile }) => {
    test.skip(!isMobile, "phone layout");
    await open(page, "#/studio", "Project registry");
    await expect(page.getByRole("complementary", { name: "Inspector" })).toBeHidden();
    await expect(page.getByRole("navigation", { name: "Destinations" })).toBeHidden();
    await page.getByRole("button", { name: "Open navigation" }).tap();
    await expect(page.getByRole("link", { name: /Knowledge/ })).toBeVisible();
    await expect(page).toHaveScreenshot("navigation-open.png");
    await page.getByRole("link", { name: /Knowledge/ }).tap();
    await expect(page).toHaveURL(/#\/knowledge/);
    await expect(page.getByRole("navigation", { name: "Destinations" })).toBeHidden();
  });

  test("panels resize from the keyboard and the size survives a reload", async ({ page, isMobile }) => {
    test.skip(isMobile, "desktop panels");
    await open(page, "#/studio", "Project registry");
    const nav = page.getByRole("navigation", { name: "Destinations" });
    const before = (await nav.boundingBox())!.width;
    await page.getByRole("separator", { name: "Resize navigation" }).focus();
    await page.keyboard.press("ArrowRight");
    await page.keyboard.press("ArrowRight");
    await expect.poll(async () => (await nav.boundingBox())!.width).toBe(before + 32);
    await page.keyboard.press("Control+B");
    await expect(page.locator(".bh-ws")).toHaveAttribute("data-nav", "collapsed");
    await page.reload();
    await expect(page.locator(".bh-ws")).toHaveAttribute("data-nav", "collapsed");
    await page.keyboard.press("Control+B");
    await expect.poll(async () => (await nav.boundingBox())!.width).toBe(before + 32);
  });

  test("the last destination is restored", async ({ page }) => {
    await open(page, "#/quality", "Engineering ledger");
    await page.goto("./");
    await expect(page).toHaveURL(/#\/quality$/);
  });

  test("keyboard: palette runs a search and arrow keys move through results", async ({ page, isMobile }) => {
    test.skip(isMobile, "keyboard");
    await open(page, "#/studio", "Project registry");
    await page.keyboard.press("Control+K");
    await page.keyboard.type("tide");
    await expect(page.getByRole("option").first()).toContainText("Search knowledge for “tide”");
    await page.keyboard.press("Enter");
    await expect(page).toHaveURL(/#\/knowledge\?q=tide/);
    const hits = page.locator(".bh-hit");
    await hits.first().focus();
    await page.keyboard.press("ArrowDown");
    await expect(hits.nth(1)).toBeFocused();
  });

  test("every destination renders without errors", async ({ page }) => {
    const errors: string[] = [];
    page.on("pageerror", (e) => errors.push(e.message));
    page.on("console", (m) => { if (m.type() === "error") errors.push(m.text()); });
    for (const d of ["studio", "lab", "toolkit", "world-engine", "assets", "knowledge", "agents", "quality"]) {
      await page.goto(`./#/${d}`);
      await expect(page.locator(".bh-main .bh-title").first()).toBeVisible();
    }
    expect(errors).toEqual([]);
  });
});
