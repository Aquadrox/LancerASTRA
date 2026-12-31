import { test, expect } from "@playwright/test";
test.use({ viewport: { width: 960, height: 540 } });
test("Serments · protection, choix au quai, signature et réputation après reprise", async ({
  page,
}) => {
  test.setTimeout(220000);
  page.setDefaultTimeout(50000);
  const errors: string[] = [];
  page.on("pageerror", (err) => errors.push(err.message));
  const key = (k: string) => page.keyboard.press(k);
  const button = (name: RegExp) => page.getByRole("button", { name });
  const click = (name: RegExp) => button(name).click();
  const suspend = async () => {
    await key("Escape");
    await click(/^Suspendre le secteur$/);
    await page.reload();
    await click(/^Reprendre le secteur$/);
  };
  await page.goto("/?webgl");
  await click(/^Paramètres$/);
  await click(/^Éco$/);
  await click(/^Retour$/);
  await click(/^Secteur libre$/);
  await key("KeyJ");
  await expect(button(/^Escorter Mira$/)).toBeInViewport();
  await click(/^Escorter Mira$/);
  await page.mouse.move(480, 270);
  await page.mouse.down();
  await expect(page.locator(".paid")).toContainText("Mira sauvée", {
    timeout: 125000,
  });
  await page.mouse.up();
  if (await page.locator(".freight-prompt.cruise").count())
    await page.locator(".freight-prompt.cruise").click();
  await page.locator(".freight-prompt.ready").waitFor();
  await key("KeyJ");
  await click(/Cacher les passagers/);
  await expect(page.locator(".expbar")).toContainText("0 CR");
  await click(/^Confirmer le choix$/);
  await expect(page.locator(".expbar")).toContainText("165 CR");
  await click(/Voir les factions/);
  await expect(page.locator(".standing").first()).toContainText("-2");
  await click(/^Station /);
  await click(/^Charger les caisses$/);
  await click(/^Activer le mode furtif$/);
  await suspend();
  await expect(button(/Mode furtif/)).toHaveAttribute("aria-pressed", "true");
  await key("KeyJ");
  await expect(page.locator(".contract-detail")).toContainText(
    "Le prix du silence",
  );
  await click(/^Rompre le contrat$/);
  await click(/^Rompre · Forges/);
  await click(/Voir les factions/);
  await expect(page.locator(".standing").nth(1)).toContainText("+1 / 10");
  await key("Escape");
  await expect(page.locator(".customs-scan")).toHaveCount(0);
  expect(errors).toEqual([]);
});
