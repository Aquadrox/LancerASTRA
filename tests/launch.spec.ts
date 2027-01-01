import { test, expect } from "@playwright/test";
test.use({ viewport: { width: 800, height: 500 } });
test("décollage · reprise des commandes et sauvegarde du fret pendant la sortie", async ({
  page,
}) => {
  test.setTimeout(155000);
  page.setDefaultTimeout(45000);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  const click = (name: string) =>
    page.getByRole("button", { name, exact: true }).click();
  const press = (code: string) => page.keyboard.press(code);
  const dock = async () => {
    await press("KeyK");
    await press("KeyK");
    await page.locator('.berth[data-phase="4"]').waitFor();
  };
  const launch = page.locator(".launch");
  await page.goto("/?webgl");
  await click("Paramètres");
  await click("Éco");
  await click("Retour");
  await click("Secteur libre");
  await dock();
  await click("Décoller");
  await expect(launch).toContainText("Station Khepri");
  await press("KeyK");
  await expect(launch).toHaveCount(0);
  await expect(page.locator(".berth-link")).toBeVisible();
  await dock();
  await click("Charger et décoller");
  await expect(launch).toContainText("Guidage automatique");
  await page.reload();
  await click("Reprendre le secteur");
  await page.locator(".account").waitFor();
  await expect(page.locator(".account")).toContainText("8/12");
  await expect(launch).toHaveCount(0);
  await expect(page.locator(".freight-prompt.cruise")).toBeVisible();
  expect(errors).toEqual([]);
});
