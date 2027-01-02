import { test, expect, type Page } from "@playwright/test";
import { runnerImport } from "vite";
test.use({ viewport: { width: 800, height: 500 } });
async function resume(page: Page, turn = false) {
  // Build a checkpoint in the belt using game rules, in an isolated Playwright profile.
  const {
    module: { data },
  } = await runnerImport<typeof import("./beltFlight")>(
    "./tests/beltFlight.ts",
  );
  if (turn) {
    const saved = data.sector!;
    saved.flight.nav = { system: "voile", index: 5, seed: 81 };
    saved.flight.group = undefined;
    saved.flight.haul = undefined;
    // Facing away from the relay, 20 m clear of the Prisme hull.
    saved.pos = [10130, 2200, 8000];
    saved.q = [0, 0, 0, 1];
    data.settings.keys.brake = "KeyP";
  }
  await page.goto("/?webgl");
  await page
    .getByRole("button", { name: "Paramètres" })
    .waitFor({ timeout: 45000 });
  await page.evaluate(
    (save) =>
      new Promise<void>((resolve, reject) => {
        const req = indexedDB.open("lancer-astra", 1);
        req.onsuccess = () => {
          const db = req.result;
          const tx = db.transaction("pilot", "readwrite");
          tx.objectStore("pilot").put(save, 1);
          tx.oncomplete = () => {
            db.close();
            resolve();
          };
          tx.onabort = () => reject(tx.error);
        };
        req.onerror = () => reject(req.error);
      }),
    data,
  );
  await page.reload();
  await page
    .getByRole("button", { name: "Reprendre le secteur", exact: true })
    .click();
}

test("détour à Lyr, reprise en anglais et commande personnalisée", async ({
  page,
}) => {
  test.setTimeout(190000);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await resume(page);
  const click = (name: string) =>
    page.getByRole("button", { name, exact: true }).click();
  const key = (code: string) => page.keyboard.press(code);
  const prompt = page.locator(".freight-prompt");
  await prompt.click();
  await expect(prompt).toContainText("Contourner", { timeout: 40000 });
  await expect(prompt).toContainText("H");
  await expect(prompt).toBeInViewport({ ratio: 1 });
  await expect(page.locator(".objective")).toContainText("Détour 1/1");
  await key("Escape");
  await click("Suspendre le secteur");
  await click("Language · English");
  await page.reload();
  await click("Resume free flight");
  await expect(prompt).toContainText("Go around", { timeout: 30000 });
  await expect(page.locator(".target.bypass")).toBeVisible();
  await key("KeyH");
  await expect(prompt).toContainText("Take control");
  await expect(page.locator(".freight-prompt.ready")).toBeVisible({
    timeout: 75000,
  });
  await expect(page.locator(".objective")).toContainText("Lyr");
  await expect(page.locator(".manifest")).toContainText("127 CR");
  await expect(page.locator(".target.bypass")).toHaveCount(0);
  expect(errors).toEqual([]);
});

test("proximité latérale et reprise immédiate en virage par frein ou clic", async ({
  page,
}) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await resume(page, true);
  const alert = page.locator('[data-kind="near"]');
  await expect(alert).toContainText("Droite");
  await expect(alert).toContainText("Proximité · 20 m");
  await expect(alert).toBeInViewport({ ratio: 1 });
  const prompt = page.locator(".freight-prompt.cruise");
  await page.keyboard.down("Space");
  await expect(page.locator(".turn-indicator")).toBeVisible();
  await page.mouse.click(400, 250);
  await expect(prompt).toContainText("Activer le guidage");
  await page.keyboard.up("Space");
  await prompt.click();
  await expect(prompt).toHaveAttribute("aria-pressed", "true");
  await page.keyboard.press("KeyP");
  await expect(prompt).toHaveAttribute("aria-pressed", "false");
  await expect(page.locator(".turn-indicator")).toHaveCount(0);
  expect(errors).toEqual([]);
});
