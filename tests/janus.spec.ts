import { test, expect } from "@playwright/test";
import { runnerImport } from "vite";
test.use({ viewport: { width: 800, height: 500 } });
test("les voix jumelles · reprise, signal au clavier personnalisé et retour à Umbra", async ({
  page,
}) => {
  test.setTimeout(150000);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  // Build a checkpoint at the anomaly using game rules, in an isolated Playwright profile.
  const {
    module: { data },
  } = await runnerImport<typeof import("./capsules")>("./tests/capsules.ts");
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
  const dial = page.locator(".rescue-sync");
  await expect(dial).toContainText("H");
  await expect(dial).toBeInViewport({ ratio: 1 });
  for (let n = 0; n < 3; n++) {
    await expect(dial).toContainText(n + "/3");
    // Real time continues during a slow Chromium frame. A missed pulse opens the next window.
    for (let attempt = 0; attempt < 5; attempt++) {
      await page
        .locator('.rescue-sync[data-hit="true"]')
        .waitFor({ timeout: 12000 });
      if (n === 1) await click("Synchroniser");
      else await page.keyboard.press("KeyH");
      await page.waitForTimeout(600);
      if (!(await dial.count()) || !(await dial.innerText()).includes(n + "/3"))
        break;
    }
    if (n === 0) {
      await page.keyboard.press("Escape");
      await click("Suspendre le secteur");
      await page.reload();
      await click("Reprendre le secteur");
    }
  }
  await expect(dial).toHaveCount(0);
  await expect(page.locator(".objective")).toContainText("Trou de ver · Umbra");
  await page.keyboard.press("KeyJ");
  await expect(page.locator(".contract-detail")).toContainText(
    "Refuge des Déliés",
  );
  expect(errors).toEqual([]);
});
