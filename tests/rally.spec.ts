import { test, expect } from "@playwright/test";
import { runnerImport } from "vite";
test.use({ viewport: { width: 800, height: 500 } });
test("rappel au portail, ancien profil et saut libre en escouade", async ({
  page,
}) => {
  test.setTimeout(190000);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  // Build a checkpoint at the gate using game rules, in an isolated Playwright profile.
  const {
    module: { data },
  } = await runnerImport<typeof import("./wingArrival")>(
    "./tests/wingArrival.ts",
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
  const squad = page.locator(".squad");
  const call = page.locator(".squad-call");
  await expect(squad).toContainText("Retard · Cormoran");
  await expect(page.locator('[data-ally="late"]')).toHaveCount(1);
  await expect(call).toContainText("U");
  await expect(call).toBeInViewport({ ratio: 1 });
  await key("KeyU");
  await expect(call).toContainText("Annuler");
  await key("Escape");
  await click("Suspendre le secteur");
  await click("Language · English");
  await page.reload();
  await click("Resume free flight");
  await expect(call).toContainText("Cancel");
  await call.click();
  await expect(call).toContainText("Recall");
  await expect(squad).toContainText("Jump ready · 3/3", { timeout: 45000 });
  await expect(page.locator('[data-ally="late"]')).toHaveCount(0);
  await key("KeyF");
  await expect(page.locator(".objective")).toContainText("The Veil");
  await expect(page.locator(".manifest")).toContainText("127 CR");
  await expect(squad).toContainText("3 in formation", { timeout: 20000 });
  await expect(call).toContainText("Speed linked");
  expect(errors).toEqual([]);
});
