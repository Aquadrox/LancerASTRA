import { expect, test, type Page } from "@playwright/test";
import { runnerImport } from "vite";

test.use({ viewport: { width: 800, height: 500 } });

async function approachOris(page: Page, pos: number[], stable = false) {
  const {
    module: { data },
  } = await runnerImport<typeof import("./beltFlight")>(
    "./tests/beltFlight.ts",
  );
  const saved = data.sector!;
  saved.flight.nav = { system: "khepri", index: 1, seed: 81 };
  saved.flight.group = undefined;
  saved.flight.haul = undefined;
  saved.pos = pos;
  data.settings.stable = stable;
  saved.q = [0, 0, 0, 1];
  saved.vel = [0, 0, 0];
  saved.flight.throttle = 0;
  data.settings.keys.brake = "KeyP";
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

test("visée libre d’Oris, correction puis frein personnalisé malgré la sélection d’Umbra", async ({
  page,
}) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await approachOris(page, [9320, 1800, 2300]);
  const objective = page.locator(".objective");
  await expect(objective).toContainText("Umbra", { timeout: 30000 });
  await page.keyboard.press("KeyL");
  const correction = page.locator('[data-gate="correct"]');
  await correction.waitFor();
  await expect(correction).toContainText("Portail · Oris");
  await expect(correction).toContainText("Gauche");
  const bounds = await correction.boundingBox();
  expect(bounds!.y + bounds!.height).toBeLessThan(205);
  await page.locator('[data-gate="brake"]').waitFor({ timeout: 60000 });
  await expect(page.locator(".gate-sight kbd")).toHaveText("P");
  await page.keyboard.press("KeyP");
  await page.locator('[data-drive="locked"]').waitFor({ state: "hidden" });
  await expect(objective).toContainText("Umbra");
  expect(errors).toEqual([]);
});

test("traversée à pleine vitesse et arrivée lisible en Éco, caméra stable", async ({
  page,
}) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await approachOris(page, [9240, 1800, 8300], true);
  await page.locator('[data-gate="accelerate"]').waitFor();
  await page.keyboard.press("KeyL");
  await page.locator('[data-drive="charging"] [data-gate="pass"]').waitFor();
  const arrival = page.locator('.jump-flash[data-system="oris"]');
  // Capture one live frame. With software WebGL the banner may have
  // unmounted between resolving a locator and inspecting the next target.
  const frame = await page.waitForFunction(
    () => {
      const el = document.querySelector('.jump-flash[data-system="oris"]');
      if (!el) return;
      return {
        title: el.querySelector("strong")?.textContent,
        region: el.querySelector("small")?.textContent,
        bottom: el.getBoundingClientRect().bottom,
        other: document.querySelector(".gate-sight, .travel-status")
          ?.textContent,
      };
    },
    undefined,
    { timeout: 65000 },
  );
  const result = (await frame.jsonValue())!;
  expect(result.title).toBe("Oris");
  expect(result.region).toBe("Ceinture minière");
  expect(result.bottom).toBeLessThan(200);
  expect(result.other).toBeUndefined();
  await arrival.waitFor({ state: "hidden" });
  await expect(page.locator(".objective")).toContainText("Le Voile");
  expect(errors).toEqual([]);
});
