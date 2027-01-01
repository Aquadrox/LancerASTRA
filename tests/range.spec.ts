import { test, expect, type Page } from "@playwright/test";
test.use({ viewport: { width: 800, height: 500 } });
function saved(page: Page) {
  return page.evaluate(
    () =>
      new Promise((ok, fail) => {
        const r = indexedDB.open("lancer-astra", 1);
        r.onsuccess = () => {
          const db = r.result,
            read = db.transaction("pilot").objectStore("pilot").get(1);
          read.onsuccess = () => {
            ok(read.result);
            db.close();
          };
          read.onerror = () => fail(read.error);
        };
        r.onerror = () => fail(r.error);
      }),
  );
}
test("essayer gratuitement, comparer deux tirs et reprendre sans modifier la sauvegarde", async ({
  page,
}) => {
  test.setTimeout(200000);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  const click = (name: string) =>
    page.getByRole("button", { name, exact: true }).click();
  const aim = async () => {
    await page.locator(".range-hud").waitFor();
    await page.mouse.move(400, 250);
    await page.keyboard.down("Space");
    await page.mouse.down();
    await page
      .getByRole("heading", { name: "Bilan de tir" })
      .waitFor({ timeout: 45000 });
    await page.mouse.up();
    await page.keyboard.up("Space");
  };
  await page.goto("/?webgl");
  await click("Paramètres");
  await click("Éco");
  await click("Retour");
  await click("Expédition");
  const seed = page.getByLabel("Graine", { exact: true });
  await seed.fill("123");
  const before = await saved(page);
  await page.locator(".talent-strip").getByText("Artilleur").click();
  await page.locator(".trait.n3").click();
  await click("Comparer les variantes");
  await page.locator(".variant").nth(2).click();
  await click("Essayer gratuitement");
  await expect(page.locator(".range-hud")).toContainText("Tir soutenu");
  await page.keyboard.press("KeyC");
  await expect(page.locator(".range-hud")).toContainText("Tire pour commencer");
  await aim();
  const cards = page.locator(".range-card");
  await expect(cards.nth(2)).toContainText("À 2,5 s");
  await expect(cards.nth(2).locator("b")).toHaveText(/^[1-9]\d* dégâts/);
  await expect(cards.first()).toHaveText(/Aucun essai/);
  await cards.first().click();
  await aim();
  await expect(page.locator(".heat-plot")).toHaveCount(2);
  await click("Canon lourd");
  await expect(page.locator(".heat-plot")).toHaveCount(0);
  await cards.nth(1).click();
  await expect(page.locator(".weapons")).toContainText("Canon lourd");
  await page.keyboard.press("KeyR");
  await expect(page.locator(".weapons")).toContainText("Laser double");
  await page.mouse.click(400, 250);
  await expect(page.locator(".range-hud")).toContainText("Dégâts");
  await page.keyboard.press("KeyR");
  await expect(page.locator(".weapons")).toContainText("Laser double");
  await expect(page.locator(".id-tag")).toHaveCount(0);
  await page.keyboard.press("Escape");
  await expect(page.locator(".heat-plot")).toHaveCount(2);
  await page.locator(".range-panel .engage").click();
  await expect(page.locator(".range-hud")).toContainText("Dégâts");
  await page.keyboard.press("Escape");
  await click("Retour au hangar");
  await expect(page.locator(".variant").nth(2)).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  await click("Retour au hangar");
  await expect(seed).toHaveValue("123");
  expect(await saved(page)).toEqual(before);
  await click("Préparer le vol");
  await page.locator(".gear").first().click();
  await page.locator(".routecard").first().click();
  await page.locator(".objective").waitFor();
  await page.keyboard.press("KeyR");
  await page.keyboard.press("Escape");
  await click("Suspendre le vol");
  const suspended = await saved(page);
  expect(suspended).toHaveProperty("snapshot.combat.gun", 1);
  await click("Stand de tir");
  await page.locator(".range-hud").waitFor();
  await page.mouse.click(400, 250);
  await page.keyboard.press("Escape");
  await click("Menu principal");
  expect(await saved(page)).toEqual(suspended);
  await click("Exercice de poursuite");
  await page.locator(".flight-coach").waitFor();
  await page.mouse.click(400, 250);
  await page.keyboard.press("Escape");
  await click("Menu principal");
  expect(await saved(page)).toEqual(suspended);
  await page.reload();
  await click("Reprendre l’expédition");
  await expect(page.locator(".weapons")).toContainText("Canon lourd");
  await expect(page.locator(".range-hud")).toHaveCount(0);
  expect(errors).toEqual([]);
});
