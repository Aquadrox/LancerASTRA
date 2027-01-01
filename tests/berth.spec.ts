import { test, expect } from "@playwright/test";

test.use({ viewport: { width: 800, height: 500 } });
test("sas de Khepri · approche facultative, services, retour et reprise extérieure", async ({
  page,
}) => {
  test.setTimeout(165000);
  page.setDefaultTimeout(45000);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  const button = (name: string) =>
    page.getByRole("button", { name, exact: true });
  const key = (code: string) => page.keyboard.press(code);
  const bay = page.locator(".berth");
  const enter = button("Entrer au sas");
  const docked = page.locator('.berth[data-phase="4"]');
  await page.goto("/?webgl");
  await button("Paramètres").click();
  await button("Éco").click();
  await button("Retour").click();
  await button("Commandes").click();
  await page
    .locator(".keylist label")
    .filter({ hasText: "Sas de station" })
    .getByRole("button")
    .click();
  await key("KeyP");
  await button("Retour").click();
  await button("Secteur libre").click();
  await key("KeyN");
  await button("3").click();
  await button("Large").click();
  await key("Escape");
  await expect(enter).toContainText("P");
  await expect(enter).toBeInViewport({ ratio: 1 });
  await enter.click();
  await expect(bay).toContainText("Ailiers à l’extérieur · 3");
  await key("Escape");
  await expect(enter).toBeVisible();
  await key("KeyP");
  await docked.waitFor();
  await expect(button("Décoller")).toBeInViewport({ ratio: 1 });
  await button("Hangar").click();
  await button("Retour au sas").click();
  await expect(docked).toBeVisible();
  await key("KeyJ");
  await button("Retour au sas").waitFor();
  await key("Escape");
  await button("Décoller").click();
  await expect(page.locator(".launch kbd")).toHaveText("P");
  await key("KeyP");
  await expect(page.locator(".squad-spacing")).toContainText("Large");
  await expect(page.locator(".dock-prompt")).toContainText(
    "Accepter et charger",
  );
  await key("KeyP");
  await key("KeyP");
  await expect(docked).toBeVisible();
  await key("KeyP");
  await enter.waitFor();
  await key("KeyP");
  await bay.waitFor();
  await page.reload();
  await button("Paramètres").click();
  await button("Caméra stable").click();
  await button("Retour").click();
  await button("Reprendre le secteur").click();
  await expect(enter).toContainText("P");
  await key("KeyP");
  await expect(docked).toBeVisible({ timeout: 3000 });
  await expect(bay).toContainText("Ailiers à l’extérieur · 3");
  await button("Décoller").click();
  await expect(page.locator(".launch")).toHaveCount(0);
  await key("KeyF");
  await page.locator(".freight-prompt.cruise").waitFor();
  await key("KeyP");
  await expect(bay).toHaveCount(0);
  expect(errors).toEqual([]);
});
