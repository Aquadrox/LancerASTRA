import { test, expect, type Page } from "@playwright/test";

test.use({ viewport: { width: 800, height: 500 } });

function controls(page: Page) {
  page.setDefaultTimeout(30000);
  return (name: string) => page.getByRole("button", { name, exact: true });
}

test("la langue persiste sans changer les touches et peut être modifiée en pause", async ({
  page,
}) => {
  const button = controls(page);
  await page.goto("/?webgl");
  await button("Paramètres").click();
  await button("Éco").click();
  await button("Retour").click();
  await button("Commandes").click();
  await button("QWERTY").click();
  await button("Amarrage").click();
  await page.keyboard.press("KeyG");
  await button("Retour").click();
  await button("Language · English").click();
  await expect(page.locator("html")).toHaveAttribute("lang", "en");
  await button("Controls").click();
  await expect(button("Dock")).toHaveText("G");
  await expect(button("QWERTY")).toHaveAttribute("aria-pressed", "true");
  await page.reload();
  await button("First flight").click();
  await expect(page.getByText("Beacon 01")).toBeVisible();
  await page.keyboard.press("Escape");
  await button("Settings").click();
  await expect(button("Eco")).toHaveAttribute("aria-pressed", "true");
  await button("Langue · Français").click();
  await expect(page.locator("html")).toHaveAttribute("lang", "fr");
  await button("Retour").click();
  await button("Reprendre").click();
  await expect(page.getByText("Balise 01")).toBeVisible();
});

test("reprend en français la même route, le même module et la même arme", async ({
  page,
}) => {
  const button = controls(page);
  await page.goto("/?webgl");
  await button("Language · English").click();
  await button("Settings").click();
  await button("Eco").click();
  await button("Back").click();
  await button("Expedition").click();
  await page.getByLabel("Seed", { exact: true }).fill("36721");
  await button("Prepare flight").click();
  await expect(page.locator(".gear").first()).toContainText("Electric arc");
  await page.locator(".gear").first().click();
  await page.locator(".routecard").first().click();
  await page.keyboard.press("KeyR");
  await expect(page.getByText("Heavy cannon")).toBeVisible();
  await page.keyboard.press("Escape");
  await button("Suspend flight").click();
  await button("Langue · Français").click();
  await page.reload();
  await button("Reprendre l’expédition").click();
  await expect(page.getByText("Canon lourd")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).toContainText("Calypso 81");
  await expect(page.getByRole("dialog")).toContainText("Arc électrique");
});
