import { test, expect } from "@playwright/test";

test.use({ viewport: { width: 800, height: 500 } });
test("départ de Khepri · comparer les caps, reprendre un vol manuel et conserver le fret", async ({
  page,
}) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  const key = (code: string) => page.keyboard.press(code);
  const click = (name: string | RegExp) =>
    page.getByRole("button", { name, exact: typeof name === "string" }).click();
  const suggestion = page.locator(".dock-links .departure-link");
  const preview = page.locator(".priorities .departure-route");
  const objective = page.locator(".objective");
  const guide = page.locator(".freight-prompt.cruise");
  await page.goto("/?webgl");
  await click("Paramètres");
  await click("Éco");
  await click("Retour");
  await click("Secteur libre");
  await expect(suggestion).toHaveCount(0);
  await key("KeyJ");
  await click(/Les six voix/);
  await click("Accepter la mission");
  await key("Escape");
  await key("KeyN");
  await page.locator(".waypoint").filter({ hasText: "Station Khepri" }).click();
  await key("KeyF");
  await expect(suggestion).toContainText("Portail · Oris");
  await key("KeyT");
  await expect(preview).toContainText("Portail · Oris");
  await key("ArrowUp");
  await expect(preview).toContainText("Onde de marée");
  await key("Escape");
  await expect(objective).toContainText("Station Khepri");
  await suggestion.click();
  await expect(objective).toContainText("Portail · Oris");
  await expect(guide).toContainText("Activer le guidage");
  await key("Escape");
  await click("Suspendre le secteur");
  await page.reload();
  await click("Reprendre le secteur");
  await expect(objective).toContainText("Portail · Oris");
  await expect(guide).toContainText("Activer le guidage");
  await expect(page.locator(".manifest")).toContainText("Cellules → Oris");
  expect(errors).toEqual([]);
});
