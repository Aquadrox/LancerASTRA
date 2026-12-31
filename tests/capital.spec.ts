import { fleetProfile } from "./profile";
import { test, expect } from "@playwright/test";

test.use({ viewport: { width: 800, height: 500 } });

test("huit coques sur petit écran et reprise du porte-drones", async ({
  page,
}) => {
  const errors: string[] = [];
  page.on("pageerror", (err) => errors.push(err.message));
  const click = (name: string) =>
    page.getByRole("button", { name, exact: true }).click();
  await page.goto("/?webgl");
  await click("Paramètres");
  await click("Éco");
  await click("Retour");
  await fleetProfile(page, ["alcyon"]);
  await click("Expédition");
  await page.locator(".fleet-open").click();
  const hulls = page.locator(".fleet-row button[aria-pressed]");
  await expect(hulls).toHaveCount(8);
  await expect(page.locator(".fleet-row")).toBeInViewport({ ratio: 1 });
  await page.getByRole("button", { name: /FR-05/ }).click();
  await expect(page.locator(".specs")).toContainText("170 pts");
  await page.getByRole("button", { name: /PD-06/ }).click();
  await click("Choisir l’Alcyon");
  await page.getByLabel("Graine", { exact: true }).fill("36721");
  await click("Préparer le vol");
  await page.locator(".gear").first().click();
  await page.locator(".routecard").first().click();
  const hud = page.locator(".weapons");
  await expect(hud).toContainText("Drones");
  await page.keyboard.press("Escape");
  await click("Suspendre le vol");
  await page.reload();
  await click("Reprendre l’expédition");
  await expect(hud).toContainText("Drones");
  await page.keyboard.down("Space");
  await page.mouse.move(400, 250);
  await page.mouse.down();
  await expect(hud).toContainText("En appui", { timeout: 30000 });
  await page.mouse.up();
  await page.keyboard.up("Space");
  expect(errors).toEqual([]);
});
