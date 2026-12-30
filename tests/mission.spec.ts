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
  await button("Lancer la mission").click();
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
  await expect(button("Lancer la mission")).toBeVisible();
  expect(errors).toEqual([]);
});
