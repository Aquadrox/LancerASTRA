import { test, expect } from "@playwright/test";

test.use({ viewport: { width: 960, height: 540 } });
test("radar, voyage, amarrage au Levant et reprise à quai", async ({
  page,
}) => {
  test.setTimeout(180000);
  page.setDefaultTimeout(75000);
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  const click = (name: string) =>
    page.getByRole("button", { name, exact: true }).click();
  const key = (code: string) => page.keyboard.press(code);
  await page.goto("/?webgl");
  await click("Paramètres");
  await click("Éco");
  await click("Retour");
  await click("Secteur libre");
  await key("KeyN");
  await click("Radar local");
  await click("×10");
  await expect(page.locator(".chart-itinerary")).toContainText("500 m");
  await click("×10");
  await click("Changer de cap · Docks du Levant");
  await page.locator(".freight-prompt.cruise").click();
  await page
    .locator(".travel-status")
    .filter({ hasText: "Cap verrouillé" })
    .waitFor();
  await page.locator(".berth-link").waitFor();
  await expect(page.locator('[data-approach="ready"]')).toContainText(
    "À portée",
  );
  await key("KeyK");
  const bay = page.locator('.berth[data-phase="4"]');
  await bay.waitFor();
  await click("Missions");
  await expect(page.locator(".requests")).toContainText("Les feux du Levant");
  await click("Retour au sas");
  await click("Hangar");
  await expect(page.locator(".requests")).toContainText("Sillage");
  await page.reload();
  await click("Reprendre le secteur");
  await expect(bay).toContainText("Docks du Levant", { timeout: 30000 });
  await click("Décoller");
  await key("KeyL");
  await page.locator(".travel-status").waitFor();
  await key("KeyL");
  await page.locator(".travel-status").waitFor({ state: "hidden" });
  expect(errors).toEqual([]);
});

test("le son du voyage suit le guidage et cesse au freinage, en pause et en mode muet", async ({
  page,
}) => {
  test.setTimeout(155000);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  // Only the main reactor and the travel drive loop in free flight. The
  // reactor never stops, even while muted. Observe the second loop's life.
  await page.addInitScript(() => {
    const start = AudioBufferSourceNode.prototype.start;
    let count = 0;
    AudioBufferSourceNode.prototype.start = function (...args) {
      if (this.loop) {
        const data = document.documentElement.dataset;
        data.loops = String(++count);
        this.addEventListener("ended", () => {
          data.loops = String(--count);
        });
      }
      start.apply(this, args);
    };
  });
  const click = (name: string) =>
    page.getByRole("button", { name, exact: true }).click();
  const key = (code: string) => page.keyboard.press(code);
  const loops = (n: number) =>
    expect(page.locator("html")).toHaveAttribute("data-loops", String(n), {
      timeout: 12000,
    });
  const charging = page.locator('[data-drive="charging"]');
  await page.goto("/?webgl");
  await click("Paramètres");
  await click("Éco");
  await click("Retour");
  await click("Secteur libre");
  await key("KeyL");
  await loops(2);
  await expect(charging).toContainText("Moteur de voyage");
  await key("Escape");
  await loops(1);
  await click("Reprendre");
  await expect(charging).toHaveCount(0);
  await key("KeyN");
  await click("Radar local");
  await click("Changer de cap · Docks du Levant");
  await page.locator(".freight-prompt.cruise").click();
  await expect(charging).toBeVisible({ timeout: 30000 });
  await loops(2);
  await expect(page.locator('[data-drive="locked"]')).toContainText(
    "2200 m/s",
    { timeout: 45000 },
  );
  // One tap can fall entirely between animation frames.
  await key("KeyS");
  await expect(page.locator(".speed")).toContainText("Sortie de voyage");
  await loops(1);
  await expect(page.locator(".travel-status")).toHaveCount(0);
  await key("Escape");
  await click("Paramètres");
  await click("Mixage audio");
  await click("Couper le son");
  await click("Retour");
  await click("Retour");
  await click("Reprendre");
  await key("KeyL");
  await expect(charging).toBeVisible();
  await expect(page.locator(".travel-status progress")).not.toHaveAttribute(
    "value",
    "0",
  );
  await loops(1);
  await key("KeyS");
  await expect(page.locator(".speed")).toContainText("Charge interrompue");
  await loops(1);
  expect(errors).toEqual([]);
});
