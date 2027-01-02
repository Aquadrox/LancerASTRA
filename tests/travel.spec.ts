import { test, expect } from "@playwright/test";

test.use({ viewport: { width: 960, height: 540 } });
test("radar, voyage, amarrage au Levant et reprise à quai", async ({
  page,
}) => {
  test.setTimeout(180000);
  page.setDefaultTimeout(75000);
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  const click = (name: string) =>
    page.getByRole("button", { name, exact: true }).click();
  const key = (code: string) => page.keyboard.press(code);
  await page.goto("/?webgl");
  await click("Paramètres");
  await click("Éco");
  await click("Retour");
  await click("Secteur libre");
  await key("KeyN");
  await click("Radar local");
  await click("×10");
  await expect(page.locator(".chart-itinerary")).toContainText("500 m");
  await click("×10");
  await click("Changer de cap · Docks du Levant");
  await page.locator(".freight-prompt.cruise").click();
  await page
    .locator(".travel-status")
    .filter({ hasText: "Cap verrouillé" })
    .waitFor();
  await page.locator(".berth-link").waitFor();
  await expect(page.locator('[data-approach="ready"]')).toContainText(
    "À portée",
  );
  await key("KeyK");
  const bay = page.locator('.berth[data-phase="4"]');
  await bay.waitFor();
  await click("Missions");
  await expect(page.locator(".requests")).toContainText("Les feux du Levant");
  await click("Retour au sas");
  await click("Hangar");
  await expect(page.locator(".requests")).toContainText("Sillage");
  await page.reload();
  await click("Reprendre le secteur");
  await expect(bay).toContainText("Docks du Levant", { timeout: 30000 });
  await click("Décoller");
  await key("KeyL");
  await page.locator(".travel-status").waitFor();
  await key("KeyL");
  await page.locator(".travel-status").waitFor({ state: "hidden" });
  expect(errors).toEqual([]);
});
