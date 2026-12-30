import { test, expect } from "@playwright/test";
test.use({ viewport: { width: 960, height: 540 } });
test("livrer à Nacre, conserver la prime et retrouver une expédition suspendue", async ({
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
  await button("Suspendre").click();
  await button("Secteur libre").click();
  await expect(page.locator(".manifest")).toContainText(
    "Cellules énergétiques",
  );
  await page.keyboard.press("Tab");
  await expect(page.locator(".manifest")).toContainText("Soute vide");
  await page.keyboard.press("Tab");
  await page.keyboard.press("KeyF");
  await expect(page.locator(".manifest")).toContainText("En soute");
  await page.keyboard.press("Escape");
  await button("Suspendre le secteur").click();
  await page.reload();
  await button("Reprendre le secteur").click();
  await expect(page.locator(".objective")).toContainText("Raffinerie de Nacre");
  await page.keyboard.down("Space");
  await page.getByText(/Livrer la cargaison/).waitFor({ timeout: 75000 });
  await page.keyboard.up("Space");
  await page.keyboard.down("KeyF");
  await page.keyboard.down("KeyF");
  await page.keyboard.up("KeyF");
  await expect(page.locator(".paid")).toContainText("+70 CR");
  await expect(page.locator(".account")).toContainText("70 CR");
  await expect(page.locator(".manifest")).toContainText("Alliages");
  await expect(page.locator(".manifest")).toContainText("Contrat proposé");
  await page.keyboard.press("Escape");
  await button("Suspendre le secteur").click();
  await page.reload();
  await button("Reprendre l’expédition").click();
  await expect(page.getByText("70 CR à quai")).toBeVisible();
  await expect(page.locator(".gear")).toHaveCount(3);
  await button("Suspendre").click();
  await button("Reprendre le secteur").click();
  await expect(page.locator(".account")).toContainText("70 CR");
  await expect(page.locator(".manifest")).toContainText("Alliages");
  expect(errors).toEqual([]);
});
