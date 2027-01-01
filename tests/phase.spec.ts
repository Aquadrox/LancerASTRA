import { expect, test } from "@playwright/test";
import { fleetProfile } from "./profile";
test.use({ viewport: { width: 800, height: 500 } });
test("simuler une esquive, acheter un point, reprendre en vol sans réactiver la protection", async ({
  page,
}) => {
  test.setTimeout(200000);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  const button = (name: string) =>
    page.getByRole("button", { name, exact: true });
  const click = async (name: string) => button(name).click();
  const key = (code: string) => page.keyboard.press(code);
  await page.goto("/?webgl");
  await click("Paramètres");
  await click("Éco");
  await click("Retour");
  await fleetProfile(page, [], 600);
  await click("Expédition");
  await page.getByLabel("Graine", { exact: true }).fill("123");
  await page.locator(".talent-strip").getByText("As du pilotage").click();
  await page.locator(".trait.n3").click();
  await click("Comparer les variantes");
  const variant = page.locator(".variant").nth(2);
  await variant.click();
  await expect(page.locator(".variant-actions button")).toBeDisabled();
  await expect(page.locator(".variants")).toBeInViewport({ ratio: 1 });
  await click("Essayer gratuitement");
  const hud = page.locator(".evasion-hud");
  await expect(hud).toContainText("Clic gauche");
  await key("KeyC");
  await expect(page.locator(".ability")).toContainText("C");
  await page.mouse.click(400, 250);
  await expect(page.locator('[data-kind="charge"]')).toBeVisible();
  await key("KeyC");
  await expect(page.getByRole("meter", { name: "Évanescence" })).toBeVisible();
  await key("Escape");
  await expect(
    page.getByRole("heading", { name: "Essai en pause" }),
  ).toBeVisible();
  await page.locator(".range-panel .engage").click();
  await expect(
    page.getByRole("heading", { name: "Bilan d’esquive" }),
  ).toBeVisible({ timeout: 50000 });
  await expect(page.locator(".pulse-list span")).toHaveCount(4);
  await expect(page.locator(".range-card").nth(2)).toContainText("Traversé");
  await click("Retour au hangar");
  await expect(variant).toHaveAttribute("aria-pressed", "true");
  await expect(page.locator(".expbar")).toContainText("600 CR à quai");
  await click("Retour à l’arbre");
  await page.locator(".trait.n0").click();
  await click("Rang 1 · 100 CR");
  await click("Rang 2 · 200 CR");
  await page.locator(".trait.n1").click();
  await click("Débloquer · 150 CR");
  await page.locator(".trait.n3").click();
  await click("Comparer les variantes");
  await page.locator(".variant").nth(1).click();
  await click("Acheter et équiper · 150 CR");
  await variant.click();
  await click("Réaffecter et équiper");
  await expect(page.locator(".tree-title")).toContainText("Évanescence");
  await click("Retour au hangar");
  await expect(page.getByLabel("Graine", { exact: true })).toHaveValue("123");
  await click("Préparer le vol");
  await page.locator(".gear").first().click();
  await page.locator(".routecard").first().click();
  await expect(page.locator(".ability")).toContainText("Évanescence");
  await key("KeyC");
  await expect(page.locator(".weapons")).toContainText("Armes suspendues");
  await key("Escape");
  await click("Suspendre le vol");
  await click("Esquive laser");
  await hud.waitFor();
  await page.mouse.click(400, 250);
  await key("Escape");
  await click("Menu principal");
  await click("Language · English");
  await page.reload();
  await click("Resume expedition");
  await expect(page.locator(".ability")).toContainText("Fade");
  await expect(page.locator(".ability.used")).toBeVisible({ timeout: 30000 });
  await key("KeyC");
  await expect(page.locator(".ability.used")).toBeVisible();
  await expect(page.locator(".evasion-hud")).toHaveCount(0);
  expect(errors).toEqual([]);
});
