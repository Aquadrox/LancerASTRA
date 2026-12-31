import { fleetProfile } from "./profile";
import { test, expect } from "@playwright/test";
test.use({ viewport: { width: 960, height: 540 } });
test("monter le Prisme, comparer un canon incompatible et décoller après rechargement", async ({
  page,
}) => {
  test.setTimeout(150000);
  page.setDefaultTimeout(30000);
  const errors: string[] = [];
  page.on("pageerror", (err) => errors.push(err.message));
  const button = (name: string) =>
    page.getByRole("button", { name, exact: true });
  const pick = (name: string) =>
    page.locator(".catalog button").filter({ hasText: name }).click();
  const slot = (name: string) =>
    page.locator(".mounts button").filter({ hasText: name }).click();
  await page.goto("/?webgl");
  await button("Paramètres").click();
  await button("Éco").click();
  await button("Retour").click();
  await fleetProfile(page, ["sillage"]);
  await button("Expédition").click();
  await button("Atelier").click();
  await button("Installer").click();
  await expect(page.locator(".mounts")).toContainText("Prisme");
  await button("Mes montages").click();
  await button("Enregistrer en A").click();
  await button("Monter · Série").click();
  await expect(page.locator(".mounts")).toContainText("Laser double");
  await page.reload();
  await button("Expédition").click();
  await button("Atelier").click();
  await button("Mes montages").click();
  await button("Monter · A").click();
  await expect(page.locator(".mounts")).toContainText("Prisme");
  await slot("Canon");
  await pick("Canon de siège");
  await expect(page.locator(".part-preview")).toContainText("64 pts");
  await expect(button("Montage impossible")).toBeDisabled();
  await expect(page.locator(".fit-info")).toContainText("16 MW");
  await button("Réacteur compatible · Horizon M").click();
  await expect(button("Acheter et monter · 120 CR")).toBeDisabled();
  await button("Sillage").click();
  await slot("Laser");
  await pick("Prisme");
  await expect(page.locator(".fit-info")).toContainText("Il manque 70 CR");
  await slot("Canon");
  await pick("Canon de siège");
  await expect(page.locator(".fit-info")).toContainText("Support moyen requis");
  await page.keyboard.press("Escape");
  await expect(page.locator(".fleet-open")).toContainText("Vanguard");
  await page.reload();
  await button("Expédition").click();
  await button("Préparer le vol").click();
  await page.locator(".gear").first().click();
  await page.locator(".routecard").first().click();
  await expect(page.getByText("Prisme", { exact: true })).toBeVisible();
  expect(errors).toEqual([]);
});
