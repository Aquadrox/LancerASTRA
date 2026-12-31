import { test, expect } from "@playwright/test";
import { runnerImport } from "vite";
test.use({ viewport: { width: 800, height: 500 } });
test("retour de prime · interception suspendue, choix de cap et reprise bilingue", async ({
  page,
}) => {
  test.setTimeout(190000);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  // Build a checkpoint at the anomaly using game rules, in an isolated Playwright profile.
  const {
    module: { data },
  } = await runnerImport<typeof import("./interception")>(
    "./tests/interception.ts",
  );
  await page.goto("/?webgl");
  const click = (name: string) =>
    page.getByRole("button", { name, exact: true }).click();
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
  await click("Reprendre le secteur");

  const key = (code: string) => page.keyboard.press(code);
  await key("KeyF");
  await click("Intercepter Nadir");
  await page.locator(".battle").waitFor();
  await key("Escape");
  await click("Suspendre le vol");
  await page.reload();
  await click("Reprendre l’interception");
  await page.mouse.move(400, 250);
  await page.keyboard.down("Space");
  const charge = page.locator('[data-kind="charge"]');
  await expect(charge).toContainText("/ L", { timeout: 35000 });
  await expect(charge).toBeInViewport({ ratio: 1 });
  await page.mouse.down();
  const result = page.locator(".return-route");
  await expect(result).toContainText("Station Khepri", { timeout: 105000 });
  await page.mouse.up();
  await page.keyboard.up("Space");
  await expect(result).toContainText(/Le Voile.*Oris.*Khepri/);
  await expect(page.locator(".expbar")).toContainText("0 CR");
  await expect(page.locator(".choose-return")).toBeInViewport({ ratio: 1 });
  await key("KeyG");
  const current = page.locator(".priority-list [aria-current]");
  await expect(current).toContainText("Le courtier des brumes");
  await expect(page.locator(".priority-list button")).toHaveCount(3);
  await page.getByRole("button", { name: /La marée silencieuse/ }).click();
  await key("Escape");
  await click("Suspendre le secteur");
  await click("Language · English");
  await page.reload();
  await click("Resume free flight");
  await key("KeyG");
  await expect(current).toContainText("The Silent Tide");
  await page.getByRole("button", { name: /The Mist Broker/ }).click();
  await expect(page.locator(".objective")).toContainText("Gate · Oris");
  await key("KeyJ");
  await expect(page.locator(".contract-detail")).toContainText(
    "Khepri Station",
  );
  await expect(page.locator(".contract-detail")).toContainText("255 CR");
  expect(errors).toEqual([]);
});
