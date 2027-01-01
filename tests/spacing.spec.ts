import { test, expect } from "@playwright/test";

test.use({ viewport: { width: 800, height: 500 } });
test("espacement au clavier et à la souris, guidage, trafic et reprise", async ({
  page,
}) => {
  test.setTimeout(150000);
  page.setDefaultTimeout(40000);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  const button = (name: string) =>
    page.getByRole("button", { name, exact: true });
  const key = (code: string) => page.keyboard.press(code);
  await page.goto("/?webgl");
  await button("Paramètres").click();
  await button("Éco").click();
  await button("Retour").click();
  await button("Secteur libre").click();
  await key("KeyN");
  await button("3").click();
  await button("Escorte").click();
  await button("Lier · 94 m/s").click();
  await button("Large").click();
  await expect(button("Large")).toHaveAttribute("aria-pressed", "true");
  await key("Escape");
  const spacing = page.locator(".squad-spacing");
  await expect(spacing).toContainText("Large");
  await expect(spacing).toContainText("En attente");
  await key("KeyF");
  const cruise = page.locator(".freight-prompt.cruise");
  await cruise.click();
  await expect(spacing).toContainText("Trafic", { timeout: 40000 });
  await expect(page.locator('[data-traffic="civil"]').first()).toBeVisible();
  await key("KeyX");
  await expect(spacing).toContainText("Standard");
  await spacing.click();
  await expect(spacing).toContainText("Serré");
  await expect(cruise).toHaveAttribute("aria-pressed", "true");
  await key("Escape");
  await button("Suspendre le secteur").click();
  await button("Commandes").click();
  await page
    .locator(".keylist label")
    .filter({ hasText: "Espacement des ailiers" })
    .getByRole("button")
    .click();
  await key("KeyP");
  await button("Retour").click();
  await button("Language · English").click();
  await page.reload();
  await button("Resume free flight").click();
  await expect(spacing).toContainText("Tight");
  await key("KeyP");
  await expect(spacing).toContainText("Wide");
  await expect(page.locator(".squad-call")).toContainText("Speed linked");
  expect(errors).toEqual([]);
});
