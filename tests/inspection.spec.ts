import { test, expect } from "@playwright/test";

test.use({ viewport: { width: 800, height: 500 } });
test("Pavillons noirs · détour, reprise et commandes en deux langues", async ({
  page,
}) => {
  test.setTimeout(180000);
  page.setDefaultTimeout(45000);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  const click = (name: string) =>
    page.getByRole("button", { name, exact: true }).click();
  const key = (code: string) => page.keyboard.press(code);
  await page.goto("/?webgl");
  await click("Paramètres");
  await click("Éco");
  await click("Retour");
  await click("Commandes");
  await click("Arme / Impulsion");
  await key("KeyH");
  await click("Retour");
  await click("Secteur libre");
  await key("KeyJ");
  await page.getByRole("button", { name: /Pavillons noirs/ }).click();
  await click("Charger les caisses");
  const scan = page.locator(".customs-scan");
  await expect(scan.locator(".evade")).toBeInViewport({ ratio: 1 });
  await expect(scan.locator(".evade kbd")).toHaveText("H");
  await key("KeyV");
  await expect(scan.locator("[aria-pressed]")).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  await key("KeyV");
  await key("KeyH");
  await expect(scan).toContainText("Détour en cours");
  await key("Escape");
  await click("Suspendre le secteur");
  await click("Language · English");
  await page.reload();
  await click("Resume free flight");
  await expect(scan).toContainText("Detour on hold", { timeout: 30000 });
  await expect(page.locator(".target.bypass")).toBeVisible();
  await key("KeyH");
  await expect(scan).toContainText("Taking detour");
  await expect(page.locator(".freight-prompt.ready")).toBeVisible({
    timeout: 85000,
  });
  await expect(scan.locator("progress")).toHaveJSProperty("value", 0);
  await expect(page.locator(".target.bypass")).toHaveCount(0);
  expect(errors).toEqual([]);
});
