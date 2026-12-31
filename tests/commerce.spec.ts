import { fleetProfile } from "./profile";
import { test, expect } from "@playwright/test";
test.use({ viewport: { width: 960, height: 540 } });
test("découvrir le signal, commercer, déléguer et retrouver Mira après reprise", async ({
  page,
}) => {
  test.setTimeout(410000);
  page.setDefaultTimeout(45000);
  const errors: string[] = [];
  page.on("pageerror", (err) => errors.push(err.message));
  const button = (name: string) =>
    page.getByRole("button", { name, exact: true });
  const press = (code: string) => page.keyboard.press(code);
  const fly = async (text: RegExp) => {
    await page.keyboard.down("Space");
    await page.getByText(text).waitFor({ timeout: 80000 });
    await page.keyboard.up("Space");
  };
  await page.goto("/?webgl");
  await button("Paramètres").click();
  await button("Éco").click();
  await button("Retour").click();
  await fleetProfile(page, ["cormoran", "sillage"]);
  await button("Expédition").click();
  await page.locator(".fleet-open").click();
  await page.locator(".fleet-row button").filter({ hasText: "CT-03" }).click();
  await expect(page.locator(".specs")).toContainText("24 unités");
  await button("Choisir le Cormoran").click();
  await button("Menu principal").click();
  await button("Secteur libre").click();
  await press("KeyB");
  await button("Sillage · Soute 8").click();
  await expect(button("Sillage · Soute 8")).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  await button("Cormoran · Soute 24").click();
  await expect(button("Cormoran · Soute 24")).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  await expect(button("Achat indisponible")).toBeDisabled();
  await expect(page.locator(".courier-row")).toHaveCount(0);
  await button("Accepter et charger").click();
  await page.getByRole("button", { name: /Activer le guidage/ }).click();
  await button("Reprendre les commandes").click();
  await page.getByRole("button", { name: /Activer le guidage/ }).click();
  await page.getByText("Suivre le signal").waitFor({ timeout: 80000 });
  await press("KeyC");
  await page
    .getByRole("button", { name: /Fouiller l’épave/ })
    .waitFor({ timeout: 80000 });
  await press("KeyF");
  await expect(page.locator(".paid")).toContainText("Canon ionique");
  await fly(/Livrer la cargaison/);
  await press("KeyF");
  await page.getByRole("button", { name: /Marché et contrats/ }).click();
  await expect(page.locator(".factions")).toContainText("Partenaire");
  await button("Acheter 1 et partir · 40 CR").click();
  await press("KeyB");
  await button("Déléguer la livraison").click();
  await button("Mettre en attente").click();
  await press("Escape");
  await press("Escape");
  await button("Suspendre le secteur").click();
  await page.reload();
  await button("Reprendre le secteur").click();
  await expect(page.locator(".courier-hud")).toContainText("En attente");
  await expect(page.locator(".account")).toContainText("30 CR");
  await press("KeyB");
  await button("Relancer le cargo").click();
  await press("KeyB");
  await fly(/Vendre le lot/);
  await press("KeyF");
  await expect(page.locator(".account")).toContainText("134 CR", {
    timeout: 55000,
  });
  await expect(page.locator(".courier-hud")).toHaveCount(0);
  await press("KeyB");
  await button("Escorter · +95 CR").click();
  await expect(button("Protéger")).toHaveAttribute("aria-pressed", "true");
  await press("KeyV");
  await expect(button("Attaquer")).toHaveAttribute("aria-pressed", "true");
  await button("Protéger").click();
  await press("KeyR");
  await expect(page.locator(".escort-stats")).toContainText("Canon lourd");
  await press("KeyR");
  await page.mouse.move(480, 270);
  await page.mouse.down();
  await expect(page.locator(".paid")).toContainText("Escorte réussie", {
    timeout: 95000,
  });
  await page.mouse.up();
  await expect(page.locator(".account")).toContainText("264 CR");
  expect(errors).toEqual([]);
});
