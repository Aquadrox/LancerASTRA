import { expect, test, type Page } from "@playwright/test";
import { runnerImport } from "vite";

test.use({ viewport: { width: 800, height: 500 } });

async function nearNoria(page: Page) {
  const {
    module: { data },
  } = await runnerImport<typeof import("./beltFlight")>(
    "./tests/beltFlight.ts",
  );
  const saved = data.sector!;
  saved.flight.nav = { system: "voile", index: 5, seed: 81 };
  saved.flight.group = undefined;
  saved.flight.haul = undefined;
  saved.pos = [6200, 1400, 3700];
  data.settings.stable = true;
  saved.q = [0, 0, 0, 1];
  saved.vel = [0, 0, 0];
  saved.flight.throttle = 0;
  data.settings.keys.ability = "KeyP";
  data.settings.keys.dock = "KeyO";
  data.legacy!.credits = 500;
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

test("SOS du Voile · détour réversible, guidage, dépannage et reprise", async ({
  page,
}) => {
  await nearNoria(page);
  const call = page.locator(".noria-call"),
    target = page.locator(".objective strong").first();
  await expect(call).toContainText("Noria");
  await expect(target).toHaveText("Relais des Échos");
  await page.keyboard.press("KeyP");
  await expect(target).toHaveText("SOS · Noria");
  await expect(call).toContainText("Relais des Échos");
  await call.click();
  await expect(target).toHaveText("Relais des Échos");
  await page.keyboard.press("KeyN");
  await page.getByRole("button", { name: "Radar local" }).click();
  await page.locator(".noria-pin").click();
  await expect(target).toHaveText("SOS · Noria");
  await page.locator(".freight-prompt.cruise").click();
  const link = page.locator(".noria-link");
  await expect(link).toContainText("Transférer", { timeout: 35000 });
  await page.keyboard.press("KeyO");
  await expect(link.locator("progress")).toBeVisible();
  await expect(page.locator(".paid")).toContainText("Noria secouru", {
    timeout: 35000,
  });
  await expect(target).toHaveText("Relais des Échos");
  await expect(page.locator(".account")).toContainText("575 CR");
  await page.reload();
  await page
    .getByRole("button", { name: "Reprendre le secteur", exact: true })
    .click();
  await expect(target).toHaveText("Relais des Échos");
  await expect(page.locator(".account")).toContainText("575 CR");
  await expect(call).toHaveCount(0);
  await page.keyboard.press("KeyN");
  await page.getByRole("button", { name: "Radar local" }).click();
  await expect(page.locator(".noria-pin")).toHaveCount(0);
});
