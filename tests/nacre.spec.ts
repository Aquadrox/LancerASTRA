import { test, expect } from "@playwright/test";
test.use({ viewport: { width: 800, height: 500 } });
test("Nacre 02 · livrer, refuser le retour, recharger puis revenir à Khepri", async ({
  page,
}) => {
  test.setTimeout(255000);
  page.setDefaultTimeout(45000);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  const button = (name: string) =>
    page.getByRole("button", { name, exact: true });
  const key = (code: string) => page.keyboard.press(code);
  const cargo = page.locator(".bay-freight");
  const guide = async () => {
    await page.keyboard.down("Space");
    await page
      .locator(".dock-prompt")
      .filter({ hasText: "Livrer la cargaison" })
      .waitFor({ timeout: 95000 });
    await page.keyboard.up("Space");
  };
  await page.goto("/?webgl");
  await button("Paramètres").click();
  await button("Éco").click();
  await button("Retour").click();
  await button("Secteur libre").click();
  await key("KeyK");
  await key("KeyK");
  await expect(cargo).toContainText("Cellules énergétiques × 8 → Nacre");
  await expect(cargo).toContainText("+70 CR");
  await button("Charger et décoller").click();
  await guide();
  await button("Accoster à Nacre").click();
  await page.locator('.berth[data-port="nacre"][data-phase="4"]').waitFor();
  await expect(cargo).toContainText("À encaisser · +70 CR");
  await expect(button("Livrer la cargaison")).toBeInViewport({ ratio: 1 });
  await key("KeyF");
  await expect(cargo).toContainText("À encaisser");
  await button("Livrer la cargaison").click();
  await expect(cargo).toContainText("Paiement reçu · +70 CR");
  await button("Voir le fret retour").click();
  await expect(cargo).toContainText("Alliages × 5 → Khepri");
  await expect(cargo).toContainText("À l’arrivée · +85 CR");
  await key("Escape");
  await expect(page.locator(".account")).toContainText("0/12");
  await page.reload();
  await button("Reprendre le secteur").click();
  await expect(page.locator(".account")).toContainText("70 CR");
  await key("KeyK");
  await key("KeyK");
  await button("Charger et décoller").click();
  await page.locator(".account").waitFor();
  await expect(page.locator(".account")).toContainText("5/12");
  await guide();
  await key("KeyK");
  await key("KeyK");
  await button("Livrer la cargaison").click();
  await expect(cargo).toContainText("Paiement reçu · +85 CR");
  await button("Décoller").click();
  await page.locator(".account").waitFor();
  await expect(page.locator(".account")).toContainText("155 CR");
  expect(errors).toEqual([]);
});
