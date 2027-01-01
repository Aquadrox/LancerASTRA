import { test, expect } from "@playwright/test";

test.use({ viewport: { width: 800, height: 500 } });
test("Embuscade · conseiller sans imposer, reprendre avec la commande personnalisée", async ({
  page,
}) => {
  page.setDefaultTimeout(40000);
  const errors: string[] = [];
  page.on("pageerror", (err) => errors.push(err.message));
  const click = (name: string) =>
    page.getByRole("button", { name, exact: true }).click();
  const key = (code: string) => page.keyboard.press(code);
  await page.goto("/?webgl");
  await click("Paramètres");
  await click("Éco");
  await click("Retour");
  await click("Commandes");
  await click("Voie rapide / Ailier");
  await key("KeyG");
  await click("Retour");
  await click("Secteur libre");
  await key("KeyJ");
  await click("Escorter Mira");
  const warning = page.locator(".ambush.sweep");
  const orders = page.locator(".wing-orders");
  await expect(warning).toContainText("À droite de Mira", { timeout: 25000 });
  await expect(warning).toBeInViewport({ ratio: 1 });
  await expect(orders.locator(".advised")).toHaveAttribute(
    "aria-pressed",
    "false",
  );
  await expect(orders.locator("kbd")).toHaveText("G");
  await key("KeyG");
  await expect(orders.locator(".advised")).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  await key("Escape");
  await click("Suspendre le secteur");
  await click("Language · English");
  await page.reload();
  await click("Resume free flight");
  await expect(orders.locator("button").nth(1)).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  await expect(page.locator(".raid-lock")).toContainText("Interceptor", {
    timeout: 30000,
  });
  await expect(page.locator(".ambush.dive")).toContainText("Above Mira", {
    timeout: 45000,
  });
  await click("Protect");
  await expect(orders.locator("button").first()).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  const guide = page.locator(".escort-stats .squad-guide");
  await expect(guide).toBeInViewport({ ratio: 1 });
  await click("Leave formation");
  await expect(guide).toHaveAttribute("aria-pressed", "false");
  await click("Follow Mira");
  await expect(guide).toHaveAttribute("aria-pressed", "true");
  expect(errors).toEqual([]);
});
