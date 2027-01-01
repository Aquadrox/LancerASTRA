import { test, expect } from "@playwright/test";
test.use({ viewport: { width: 960, height: 540 } });
test("reprendre le défi après minuit, esquiver le Spectre et enregistrer le score", async ({
  page,
}) => {
  test.setTimeout(240000);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  const click = (name: string) =>
    page.getByRole("button", { name, exact: true }).click();
  await page.clock.setFixedTime(new Date("2030-12-31T23:59:58Z"));
  await page.goto("/?webgl");
  await click("Paramètres");
  await click("Éco");
  await click("Retour");
  await click("Expédition");
  const daily = page.locator(".daily");
  await expect(daily).toContainText("180 CR");
  await daily.click();
  const first = page.locator(".gear").first();
  await first.click();
  const tech = page.locator(".blackbox button").first();
  await tech.click();
  const patrol = page.locator(".routecard").first();
  await expect(patrol).toContainText("100 pts");
  async function fight(goal: string) {
    await patrol.click();
    await page.keyboard.down("Space");
    await page.mouse.move(480, 270);
    await page.mouse.down();
    await page.getByText(goal, { exact: true }).waitFor({ timeout: 65000 });
    await page.mouse.up();
    await page.keyboard.up("Space");
  }
  await fight("Choisis un module");
  await expect(page.getByRole("button", { name: /Extraire/ })).toHaveCount(0);
  await first.click();
  await expect(patrol).toContainText("Spectre");
  await click("Suspendre");
  await page.clock.setFixedTime(new Date("2031-01-01T00:00:05Z"));
  await page.reload();
  await click("Reprendre l’expédition");
  await expect(page.locator(".expbar")).toContainText("2030-12-31");
  await expect(tech).toHaveAttribute("aria-pressed", "true");
  await tech.click();
  await expect(patrol).not.toContainText("Spectre");
  const lure = page.locator(".lure");
  await lure.click();
  await expect(patrol).toContainText("225 pts");
  await expect(patrol).toContainText("Spectre");
  await lure.click();
  await expect(patrol).toContainText("150 pts");
  await expect(patrol).not.toContainText("Spectre");
  await fight("Défi réussi");
  const stats = page.locator(".daily-stats tbody");
  await expect(stats).toContainText("Braise");
  await expect(stats).toContainText("Sans tech");
  await expect(stats.locator("td").nth(1)).toContainText("%");
  await expect(page.locator(".result")).toContainText("180 CR");
  await click("Retour au hangar");
  await expect(daily).toContainText("2031-01-01");
  await page.clock.setFixedTime(new Date("2030-12-31T23:59:59Z"));
  await page.reload();
  await click("Expédition");
  await expect(daily).toContainText("Record");
  await expect(page.locator(".expbar")).toContainText("180 CR");
  expect(errors).toEqual([]);
});
