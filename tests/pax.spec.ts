import { test, expect } from "@playwright/test";
test.use({ viewport: { width: 800, height: 500 } });
test("embarquer Pax, suspendre pendant le contrôle et extraire sa prime une fois", async ({
  page,
}) => {
  test.setTimeout(270000);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  const button = (name: string) =>
    page.getByRole("button", { name, exact: true });
  const click = (name: string) => button(name).click();
  const prepare = async () => {
    await page.getByLabel("Graine", { exact: true }).fill("36721");
    await click("Préparer le vol");
    await page.locator(".gear").first().click();
  };
  const patrol = async () => {
    await page.locator(".routecard").first().click();
    await page.locator(".weapons").waitFor();
  };
  const extract = async (credits: number, smuggle = false) => {
    await page.keyboard.down("Space");
    if (smuggle) await page.keyboard.down("KeyD");
    await page.mouse.move(400, 250);
    await page.mouse.down();
    if (smuggle) {
      await expect(page.locator(".customs.clear")).toBeVisible({
        timeout: 20000,
      });
      await page
        .locator(".customs")
        .waitFor({ state: "hidden", timeout: 35000 });
      await page.keyboard.up("KeyD");
    }
    const action = "Extraire " + credits + " CR";
    await button(action).waitFor({ timeout: 90000 });
    await page.mouse.up();
    await page.keyboard.up("Space");
    await click(action);
  };
  await page.goto("/?webgl");
  await click("Paramètres");
  await click("Éco");
  await click("Retour");
  await click("Expédition");
  await prepare();
  await patrol();
  await extract(100);
  await click("Retour au hangar");
  await click("Équipage");
  await click("Embarquer Pax");
  await click("Retour au hangar");
  await prepare();
  await click("Charger le colis");
  await expect(page.locator(".pax-offer")).toContainText("42 m");
  await patrol();
  await page.keyboard.press("Escape");
  await click("Suspendre le vol");
  await page.reload();
  await click("Reprendre l’expédition");
  await extract(190, true);
  await expect(page.locator(".result")).toContainText("90 CR inclus");
  await expect(page.locator(".expbar")).toContainText("290 CR à quai");
  await page.reload();
  await click("Expédition");
  await prepare();
  await expect(page.locator(".routecard")).toHaveCount(2);
  await expect(page.locator(".pax-offer")).toHaveCount(0);
  expect(errors).toEqual([]);
});
