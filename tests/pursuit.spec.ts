import { test, expect } from "@playwright/test";

test.use({ viewport: { width: 800, height: 500 } });
test("retrouver l’intercepteur, basculer la poursuite et comparer le tir manuel", async ({
  page,
}) => {
  test.setTimeout(230000);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  const click = (name: string) =>
    page.getByRole("button", { name, exact: true }).click();
  const coach = page.locator(".flight-coach");
  const card = page.locator(".pursuit-panel .range-card");
  const finish = async () => {
    await page
      .getByRole("heading", { name: "Bilan de poursuite" })
      .waitFor({ timeout: 60000 });
    await page.mouse.up();
  };
  await page.goto("/?webgl");
  await click("Paramètres");
  await click("Éco");
  await click("Une pression");
  await click("Retour");
  await click("Expédition");
  const seed = page.getByLabel("Graine", { exact: true });
  await seed.fill("123");
  await click("Poursuite");
  await expect(coach).toContainText("Tire pour commencer");
  await page.keyboard.press("KeyR");
  await expect(page.locator(".weapons")).toContainText("Laser double");
  await page.mouse.move(400, 250);
  await page.mouse.down();
  await expect(coach).toHaveAttribute("data-rear", "true", { timeout: 40000 });
  await expect(page.locator('svg g[data-rear="true"]')).toHaveCount(1);
  await finish();
  await expect(card.first()).toContainText("Sans poursuite");
  await click("Passage avec conseils");
  await coach.waitFor();
  await page.mouse.click(400, 250);
  await expect(coach).toContainText("Appuie sur Espace", { timeout: 40000 });
  await page.keyboard.press("Space");
  await expect(coach).toContainText("Réappuie sur Espace", { timeout: 30000 });
  await page.keyboard.press("Space");
  await expect(coach).toHaveAttribute("data-tracking", "false");
  await page.mouse.down();
  await finish();
  await expect(card.nth(1)).toContainText("Reprise réussie");
  await click("Dernier passage");
  await coach.waitFor();
  await page.keyboard.press("Space");
  await page.mouse.down();
  await finish();
  await expect(card.last()).toContainText("Aucun tir");
  await expect(page.locator(".pursuit-delta")).toContainText("Tire en manuel");
  await click("Refaire ce passage");
  await coach.waitFor();
  await page.mouse.click(400, 250);
  await finish();
  await expect(page.locator(".pursuit-delta")).toContainText("Écart en manuel");
  await click("Nouvelle série");
  await coach.waitFor();
  await page.keyboard.press("Escape");
  await expect(card.first()).toContainText("10.0 s");
  await click("Retour au hangar");
  await expect(seed).toHaveValue("123");
  expect(errors).toEqual([]);
});
