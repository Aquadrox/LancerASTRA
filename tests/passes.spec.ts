import { test, expect } from "@playwright/test";

test.use({ viewport: { width: 800, height: 500 } });
test("le raccourci configuré reprend le tireur du radar sans remplacer Tab", async ({
  page,
}) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  const key = (code: string) => page.keyboard.press(code);
  const click = (name: string) =>
    page.getByRole("button", { name, exact: true }).click();
  await page.goto("/?webgl");
  await click("Paramètres");
  await click("Éco");
  await click("Retour");
  await click("Commandes");
  await click("Changer d’objectif");
  await key("KeyG");
  await click("Retour");
  await click("Défense de Khepri");
  await expect(page.locator(".bearing .pass-phase")).toBeInViewport({
    timeout: 30000,
  });
  await key("Tab");
  await key("Tab");
  await expect(page.locator('.enemy[data-target="2"]')).toBeVisible();
  const hint = page.locator(".last-shooter");
  await expect(hint.locator("kbd")).toHaveText("G", { timeout: 45000 });
  await expect(hint).toBeInViewport({ ratio: 1 });
  await key("KeyG");
  await expect(hint).toContainText("Tireur ciblé");
  const ids = await page.evaluate(() => [
    document.querySelector(".last-shooter")?.getAttribute("data-shooter"),
    document
      .querySelector("circle[data-shooter]")
      ?.getAttribute("data-shooter"),
    document
      .querySelector('.enemy.selected[data-attacker="true"]')
      ?.getAttribute("data-target"),
  ]);
  expect(ids[0]).toMatch(/^[012]$/);
  expect(new Set(ids).size).toBe(1);
  await key("Tab");
  await expect(
    page.locator('.enemy[data-target="' + ids[0] + '"]'),
  ).toHaveCount(0);
  await page.mouse.move(400, 498);
  await expect(
    page.locator('.bearing[data-above="true"] .pass-phase'),
  ).toBeInViewport({ ratio: 1 });
  expect(errors).toEqual([]);
});
