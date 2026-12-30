import { test, expect } from "@playwright/test";

test.use({ viewport: { width: 800, height: 500 } });
test("premier vol, repli WebGL 2, pause et retour à quai", async ({ page }) => {
  test.setTimeout(240_000);
  page.setDefaultTimeout(30_000);
  const errors: string[] = [];
  page.on("pageerror", (err) => errors.push(err.message));
  page.on("console", (message) => {
    if (message.type() === "error") errors.push(message.text());
  });
  const button = (name: string) =>
    page.getByRole("button", { name, exact: true });
  await page.goto("/?webgl");
  await button("Paramètres").click();
  await button("Éco").click();
  await page.getByRole("checkbox").check();
  await button("Retour").click();
  await button("Commandes").click();
  await button("QWERTY").click();
  await expect(button("Amarrage")).toHaveText("F");
  await button("Amarrage").click();
  await page.keyboard.press("KeyG");
  await button("Retour").click();
  console.log("Réglages modifiés");
  await page.reload();
  await expect(page.getByText(/WebGL 2 ·/)).toBeVisible({ timeout: 30000 });
  await button("Paramètres").click();
  await expect(button("Éco")).toHaveAttribute("aria-pressed", "true");
  await button("Retour").click();
  await button("Premier vol").click();
  await expect(page.getByText("Balise 01")).toBeVisible();
  await page.keyboard.press("Escape");
  await button("Reprendre").click();
  console.log("Vol lancé");
  await page.keyboard.down("Space");
  for (const name of [
    "Balise 02",
    "Balise 03",
    "Point d’observation",
    "Station Khepri",
    "G S’amarrer",
  ]) {
    await expect(page.getByText(name, { exact: true })).toBeVisible({
      timeout: 85_000,
    });
    console.log(name, await page.locator(".fps").innerText());
  }
  await page.keyboard.down("KeyG");
  await expect(page.getByText("Mission accomplie")).toBeVisible({
    timeout: 10_000,
  });
  await page.keyboard.up("Space");
  await page.keyboard.up("KeyG");
  await button("Menu principal").click();
  await expect(button("Premier vol")).toBeVisible();
  expect(errors).toEqual([]);
});

test("postcombustion épuisée et défense du secteur", async ({ page }) => {
  test.setTimeout(150000);
  page.setDefaultTimeout(25000);
  const errors: string[] = [];
  page.on("pageerror", (err) => errors.push(err.message));
  page.on("console", (message) => {
    if (message.type() === "error") errors.push(message.text());
  });
  const button = (name: string) =>
    page.getByRole("button", { name, exact: true });
  await page.goto("/?webgl");
  await button("Paramètres").click();
  await button("Éco").click();
  await button("Retour").click();
  await button("Premier vol").click();
  await page.keyboard.down("Shift");
  await expect(page.getByText("Refroidissement")).toBeVisible({
    timeout: 15000,
  });
  await expect(page.locator(".sight .drive-stat")).toContainText("s");
  await expect(page.getByText(/Relancer · Maj/)).toBeVisible({
    timeout: 18000,
  });
  await page.keyboard.up("Shift");
  await page.keyboard.down("Shift");
  await expect(page.locator(".reactor")).toContainText("Postcombustion");
  await page.keyboard.up("Shift");
  await page.keyboard.press("Escape");
  await button("Menu principal").click();
  await button("Défense de Khepri").click();
  await expect(page.locator('.sight [role="meter"]')).toHaveCount(2);
  await expect(page.locator(".bearing")).toContainText("°");
  await page.keyboard.press("Tab");
  await expect(page.getByText("Épervier 02")).toBeVisible();
  await page.keyboard.press("KeyR");
  await expect(page.getByText("Canon lourd")).toBeVisible();
  await page.keyboard.press("KeyR");
  await page.keyboard.down("Space");
  await expect(page.getByText("Clic droit")).toBeVisible({ timeout: 14000 });
  await page.mouse.move(400, 250);
  await page.mouse.click(400, 250, { button: "right" });
  await expect(page.getByText(/Missiles × 5/)).toBeVisible();
  await page.mouse.down();
  await expect(page.locator(".sight .heat-stat")).not.toHaveText("0%", {
    timeout: 8000,
  });
  await expect(page.getByText("Détruis le Briseur")).toBeVisible({
    timeout: 50000,
  });
  await expect(page.getByText("Mission accomplie")).toBeVisible({
    timeout: 50000,
  });
  await page.mouse.up();
  await page.keyboard.up("Space");
  await expect(page.getByText(/Victoires 1/)).toBeVisible();
  expect(errors).toEqual([]);
});
