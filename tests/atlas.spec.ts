import { test, expect } from "@playwright/test";
test.use({ viewport: { width: 800, height: 500 } });
test("carte, fret interstellaire, traversée, reprise et mine", async ({
  page,
}) => {
  test.setTimeout(180000);
  page.setDefaultTimeout(45000);
  const errors: string[] = [];
  page.on("pageerror", (err) => errors.push(err.message));
  page.on("console", (m) => {
    if (m.type() === "error") errors.push(m.text());
  });
  const click = (name: string) =>
    page.getByRole("button", { name, exact: true }).click();
  await page.goto("/?webgl");
  await click("Paramètres");
  await click("Éco");
  await click("Retour");
  await click("Secteur libre");
  await page.keyboard.press("KeyN");
  await page.locator(".waypoint").filter({ hasText: "Station Khepri" }).click();
  await page.keyboard.press("KeyF");
  await expect(page.locator(".manifest")).toContainText("Cellules → Oris");
  await page.keyboard.press("KeyN");
  await page.locator(".waypoint").first().click();
  await page.locator(".freight-prompt.cruise").click();
  await page.locator(".freight-prompt.ready").click();
  await expect(page.locator(".objective")).toContainText("Portail · Le Voile");
  await page.keyboard.press("Escape");
  await click("Suspendre le secteur");
  await page.reload();
  await click("Reprendre le secteur");
  await page.keyboard.press("KeyN");
  await click("3");
  await click("Escorte");
  await click("Lier · 94 m/s");
  await page.locator(".waypoint").filter({ hasText: "Mines d’Oris" }).click();
  await expect(page.locator(".manifest")).toContainText("3 en formation");
  await page.locator(".freight-prompt.cruise").click();
  await page.locator(".freight-prompt.ready").click();
  await expect(page.locator(".account")).toContainText("100 CR");
  await expect(page.locator(".objective")).toContainText("Veilleurs +2");
  await click("Affréter Tessa · +60 CR");
  await page.keyboard.press("KeyC");
  await expect(page.locator(".objective")).toContainText("155 m");
  await expect(page.locator(".manifest")).toContainText("90 CR à l’arrivée", {
    timeout: 60000,
  });
  expect(errors).toEqual([]);
});
