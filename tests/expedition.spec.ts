import { fleetProfile } from "./profile";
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
  await expect(page.locator(".stake")).toContainText("−80 CR");
  await button("Extraire 100 CR").click();
  await expect(page.locator(".sector-log caption")).toHaveText(
    "Coque par secteur",
  );
  await expect(page.locator(".sector-log tbody tr")).not.toContainText("—");
  await expect(page.getByText("Extraction réussie")).toBeVisible();
  await expect(page.getByText(/Compétences? débloquée.*Siphon/)).toBeVisible();
  await button("Retour au hangar").click();
  const strip = page.locator(".talent-strip");
  await strip.getByText("As du pilotage").click();
  await button("Rang 1 · 100 CR").click();
  await expect(page.locator(".trait.n0")).toContainText("Radiateur · 1/4");
  await button("Explorateur").click();
  await button("Équiper").click();
  await button("Retour au hangar").click();
  await button("Menu principal").click();
  await page.reload();
  await button("Expédition").click();
  await expect(strip).toContainText("Radiateur · 1/4");
  await expect(strip).toContainText("Siphon · Équipée");
  await expect(page.getByText("0 CR à quai", { exact: true })).toBeVisible();
  await page.getByLabel("Graine", { exact: true }).fill("123");
  await button("Préparer le vol").click();
  await page.locator(".gear").first().click();
  await page.locator(".routecard").first().click();
  await expect(page.locator(".ability")).toContainText("Siphon");
  await page.keyboard.press("KeyC");
  await expect(
    page.getByText("Réserve pleine · Siphon disponible"),
  ).toBeVisible();
  await expect(page.locator(".ability")).not.toHaveClass(/used/);
  const weapons = page.locator(".weapons");
  await expect(weapons).toContainText("Missiles × 6");
  await page.keyboard.down("Space");
  await expect(weapons.locator(".locked")).toContainText("Clic droit", {
    timeout: 18000,
  });
  await page.mouse.click(480, 270, { button: "right" });
  await page.keyboard.up("Space");
  await expect(weapons).toContainText("Missiles × 5");
  await page.keyboard.press("KeyC");
  await expect(page.locator(".siphon-pop .ammo")).toHaveText("+1");
  await expect(weapons).toContainText("Missiles × 6");
  await expect(page.locator(".ability.used")).toBeVisible();
  expect(errors).toEqual([]);
});

test("inspecter une coque, annuler puis décoller en Sillage", async ({
  page,
}) => {
  test.setTimeout(110000);
  const errors: string[] = [];
  page.on("pageerror", (err) => errors.push(err.message));
  const button = (name: string) =>
    page.getByRole("button", { name, exact: true });
  await page.goto("/?webgl");
  await button("Paramètres").click();
  await button("Éco").click();
  await button("Retour").click();
  await fleetProfile(page, ["sillage"]);
  await button("Expédition").click();
  const seed = page.getByLabel("Graine", { exact: true });
  await seed.fill("36721");
  const open = page.locator(".fleet-open");
  const preview = page
    .locator(".fleet-row")
    .getByRole("button", { name: /VX-02/ });
  await open.click();
  await preview.click();
  await expect(page.locator(".specs")).toContainText("260 m/s");
  await page.keyboard.press("Escape");
  await expect(open).toContainText("Vanguard");
  await open.click();
  await preview.click();
  await button("Choisir le Sillage").click();
  await expect(seed).toHaveValue("36721");
  await button("Menu principal").click();
  await page.reload();
  await button("Expédition").click();
  await expect(open).toContainText("Sillage");
  await button("Préparer le vol").click();
  await expect(page.locator(".cargo")).toContainText("Sillage");
  await page.locator(".gear").first().click();
  await page.locator(".routecard").first().click();
  await expect(page.locator(".gauges")).toContainText("Bouclier100%");
  await page.keyboard.down("Shift");
  await expect(page.locator(".sight .drive-stat")).toContainText("s", {
    timeout: 20000,
  });
  await page.keyboard.up("Shift");
  await page.keyboard.press("Escape");
  await button("Suspendre le vol").click();
  await page.reload();
  await button("Reprendre l’expédition").click();
  await expect(page.locator(".hud")).toBeVisible();
  expect(errors).toEqual([]);
});
