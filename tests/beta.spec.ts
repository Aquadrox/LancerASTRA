import { test, expect } from "@playwright/test";
test.use({ viewport: { width: 800, height: 500 } });
test("régler le confort, basculer le guidage et esquiver une onde avec une touche réaffectée", async ({
  page,
}) => {
  test.setTimeout(150000);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  const button = (name: string) =>
    page.getByRole("button", { name, exact: true });
  const click = (name: string) => button(name).click();
  const press = (code: string) => page.keyboard.press(code);
  await page.goto("/?webgl");
  await click("Paramètres");
  await expect(button("Retour")).toBeInViewport({ ratio: 1 });
  await click("Éco");
  await click("Caméra stable");
  await click("Contraste renforcé");
  await click("Une pression");
  await click("Retour");
  await click("Commandes");
  await click("Translation gauche");
  await press("KeyH");
  await click("Retour");
  await page.reload();
  await click("Paramètres");
  for (const name of [
    "Éco",
    "Caméra stable",
    "Contraste renforcé",
    "Une pression",
  ])
    await expect(button(name)).toHaveAttribute("aria-pressed", "true");
  await press("Escape");
  await click("Premier vol");
  await expect(page.locator(".hud.contrast")).toBeVisible();
  await press("Space");
  await expect(page.locator(".assist")).toContainText("Couper");
  await press("Space");
  await expect(page.locator(".assist")).toContainText("Activer");
  await press("Space");
  await press("KeyS");
  await expect(page.locator(".assist")).toContainText("Activer");
  await press("Escape");
  await click("Menu principal");
  await click("Expédition");
  await page.locator(".daily").click();
  await page.locator(".gear").first().click();
  await page.locator(".routecard").filter({ hasText: "Onde ionique" }).click();
  await press("Space");
  await page.keyboard.down("KeyH");
  await expect(page.locator(".customs")).toContainText("H");
  await expect(page.locator(".objective")).toContainText("Esquive · +25 pts", {
    timeout: 30000,
  });
  await page.keyboard.up("KeyH");
  await expect(page.locator(".objective")).toContainText("Couper la poursuite");
  expect(errors).toEqual([]);
});
