import { test, expect } from "@playwright/test";
test.use({ viewport: { width: 960, height: 540 } });
test("reprendre en plein combat, extraire et investir une seule fois", async ({
  page,
}) => {
  test.setTimeout(180000);
  page.setDefaultTimeout(30000);
  const errors: string[] = [];
  page.on("pageerror", (err) => errors.push(err.message));
  const button = (name: string) =>
    page.getByRole("button", { name, exact: true });
  await page.goto("/?webgl");
  await button("Paramètres").click();
  await button("Éco").click();
  await button("Retour").click();
  await button("Expédition").click();
  await page.getByLabel("Graine", { exact: true }).fill("36721");
  await button("Préparer le vol").click();
  await expect(page.locator(".gear")).toHaveCount(3);
  await page.locator(".gear").first().click();
  await expect(page.locator(".routecard")).toHaveCount(2);
  await page.locator(".routecard").first().click();
  await page.keyboard.press("KeyR");
  await expect(page.getByText("Canon lourd")).toBeVisible();
  await page.keyboard.press("Escape");
  await button("Suspendre le vol").click();
  await page.reload();
  await button("Reprendre l’expédition").click();
  await expect(page.getByText("Canon lourd")).toBeVisible();
  await page.keyboard.press("KeyR");
  await page.keyboard.down("Space");
  await page.mouse.move(480, 270);
  await page.mouse.down();
  await button("Extraire 100 CR").waitFor({ timeout: 50000 });
  await page.mouse.up();
  await page.keyboard.up("Space");
  await button("Extraire 100 CR").click();
  await expect(page.getByText("Extraction réussie")).toBeVisible();
  await button("Retour au hangar").click();
  await page.locator(".upgrade").last().click();
  await expect(page.locator(".upgrade").last()).toContainText("1 / 4");
  await button("Menu principal").click();
  await page.reload();
  await button("Expédition").click();
  await expect(page.locator(".upgrade").last()).toContainText("1 / 4");
  await expect(page.getByText("0 CR à quai", { exact: true })).toBeVisible();
  expect(errors).toEqual([]);
});
