import { test, expect } from "@playwright/test";

test.use({ viewport: { width: 800, height: 500 } });
test("calibrer la voie avec Yuna et retrouver le paiement après reprise", async ({
  page,
}) => {
  test.setTimeout(170000);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  const click = (name: string) =>
    page.getByRole("button", { name, exact: true }).click();
  const press = (code: string) => page.keyboard.press(code);
  await page.goto("/?webgl");
  await click("Paramètres");
  await click("Éco");
  await click("Retour");
  await click("Secteur libre");
  await press("KeyF");
  await page.locator(".lane-toggle").click();
  await page.getByText("Livrer la cargaison").waitFor({ timeout: 55000 });
  await press("KeyF");
  await expect(page.locator(".account")).toContainText("70 CR");
  await press("KeyF");
  await expect(page.locator(".lane-task")).toContainText("Yuna");
  await press("KeyV");
  await expect(page.locator(".lane-toggle")).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  await press("Escape");
  await click("Suspendre le secteur");
  await page.reload();
  await click("Reprendre le secteur");
  await page.getByText("Livrer la cargaison").waitFor({ timeout: 55000 });
  await expect(page.locator(".lane-task")).toContainText("3/3");
  await press("KeyF");
  await expect(page.locator(".paid")).toContainText("Yuna +90 CR");
  await expect(page.locator(".account")).toContainText("245 CR");
  await page.reload();
  await click("Reprendre le secteur");
  await expect(page.locator(".account")).toContainText("245 CR");
  await press("KeyF");
  await expect(page.locator(".lane-task")).toHaveCount(0);
  expect(errors).toEqual([]);
});
