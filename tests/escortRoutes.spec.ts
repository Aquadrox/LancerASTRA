import { test, expect } from "@playwright/test";
test.use({ viewport: { width: 800, height: 500 } });
test("Arc de l’Aurore · comparer les deux issues, quitter et retrouver Mira après reprise", async ({
  page,
}) => {
  test.setTimeout(190000);
  page.setDefaultTimeout(40000);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  const button = (name: RegExp) => page.getByRole("button", { name });
  const key = (code: string) => page.keyboard.press(code);
  await page.goto("/?webgl");
  await button(/^Paramètres$/).click();
  await button(/^Éco$/).click();
  await button(/^Retour$/).click();
  await button(/^Secteur libre$/).click();
  await key("KeyJ");
  const direct = button(/Voie directe/),
    arc = button(/Arc de l’Aurore/);
  const offers = page.locator(".decision b");
  await expect(direct).toHaveAttribute("aria-pressed", "true");
  await expect(offers).toHaveText(["165 CR", "205 CR"]);
  await arc.click();
  await expect(arc).toContainText("4 vagues");
  await expect(offers).toHaveText(["240 CR", "280 CR"]);
  await expect(page.locator(".requests .chapter b")).toHaveText("280 CR");
  await direct.click();
  await expect(offers).toHaveText(["165 CR", "205 CR"]);
  await arc.click();
  await expect(button(/^Escorter Mira$/)).toBeInViewport({ ratio: 1 });
  await button(/^Escorter Mira$/).click();
  await expect(page.locator(".convoy-goal")).toContainText("Aurore");
  await key("KeyB");
  await expect(page.locator(".route-label")).toContainText("Arc de l’Aurore");
  await button(/^Reprendre l’escorte$/).click();
  await button(/^Quitter la formation$/).click();
  await key("Escape");
  await button(/^Suspendre le secteur$/).click();
  await button(/^Language · English$/).click();
  await page.reload();
  await button(/^Resume free flight$/).click();
  await expect(button(/^Follow Mira$/)).toHaveAttribute(
    "aria-pressed",
    "false",
  );
  await button(/^Follow Mira$/).click();
  await key("KeyJ");
  await expect(page.locator(".accepted-route")).toContainText(
    "Aurore arc · 35 s · 4 waves",
  );
  await expect(page.locator(".escort-routes")).toHaveCount(0);
  await expect(offers).toHaveText(["240 CR", "280 CR"]);
  expect(errors).toEqual([]);
});
