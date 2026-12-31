import { test, expect } from "@playwright/test";
test.use({ viewport: { width: 960, height: 540 } });
test("du premier signal à l’achat du Sillage, avec reprise du journal", async ({
  page,
}) => {
  test.setTimeout(190000);
  page.setDefaultTimeout(55000);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  const click = (name: string) =>
    page.getByRole("button", { name, exact: true }).click();
  const key = (k: string) => page.keyboard.press(k);
  const fly = async () => {
    await page.locator(".freight-prompt.cruise").click();
    await page.locator(".freight-prompt.ready").waitFor();
  };
  await page.goto("/?webgl");
  await click("Paramètres");
  await click("Éco");
  await click("Retour");
  await click("Expédition");
  await page.locator(".fleet-open").click();
  const preview = () => page.getByRole("button", { name: /VX-02/ }).click();
  await preview();
  await expect(
    page.getByRole("button", { name: /Acheter · 140 CR/ }),
  ).toBeDisabled();
  await key("Escape");
  await click("Menu principal");
  await click("Secteur libre");
  await key("KeyJ");
  await page.getByRole("button", { name: /La marée silencieuse/ }).click();
  await click("Accepter la mission");
  await click("Suivre et tracer le cap");
  await fly();
  await key("KeyF");
  await expect(page.locator(".account")).toContainText("60 CR");
  await key("Escape");
  await click("Suspendre le secteur");
  await page.reload();
  await click("Reprendre le secteur");
  await key("KeyJ");
  await click("Suivre et tracer le cap");
  await fly();
  await key("KeyJ");
  await page.getByRole("button", { name: /En cours/ }).click();
  await click("Réclamer · 80 CR");
  await key("Escape");
  await expect(page.locator(".account")).toContainText("140 CR");
  await key("Escape");
  await click("Suspendre le secteur");
  await click("Expédition");
  await page.locator(".fleet-open").click();
  await preview();
  await click("Acheter · 140 CR");
  await click("Choisir le Sillage");
  await page.reload();
  await click("Expédition");
  await expect(page.locator(".fleet-open")).toContainText("Sillage");
  expect(errors).toEqual([]);
});
test("achat au quai de Khepri et embarquement immédiat", async ({ page }) => {
  const click = (name: RegExp) => page.getByRole("button", { name }).click();
  await page.goto("/?webgl");
  await click(/^Paramètres$/);
  await click(/^Éco$/);
  await click(/^Retour$/);
  await fleetProfile(page, [], 210);
  await click(/^Secteur libre$/);
  await page.keyboard.press("KeyJ");
  await click(/^Hangar/);
  await click(/Cormoran/);
  await click(/Acheter · 210 CR/);
  await click(/Piloter · Cormoran/);
  await page.keyboard.press("Escape");
  await expect(page.locator(".account")).toContainText("0/24");
  await page.keyboard.press("Escape");
  await click(/Suspendre le secteur/);
  await page.reload();
  await click(/Reprendre le secteur/);
  await expect(page.locator(".account")).toContainText("0/24");
});
import { fleetProfile } from "./profile";
