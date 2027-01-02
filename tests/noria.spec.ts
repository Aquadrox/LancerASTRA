import { expect, test, type Page } from "@playwright/test";
import { runnerImport } from "vite";

test.use({ viewport: { width: 800, height: 500 } });

async function nearNoria(page: Page, rescued: boolean | "both" = false) {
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
  if (rescued) {
    data.legacy!.network!.noria = "saved";
    // A β46 profile approaching Prism, before the first radio greeting.
    saved.flight.nav.index = 4;
    saved.flight.time = 155;
    saved.pos = [10123, 2186, 7987];
    data.settings.keys.berth = "KeyU";
    if (rescued === "both") {
      saved.flight.moored = true;
      saved.flight.haul = { kind: "noria", to: "prism", fee: 65 };
      saved.flight.express = { from: "echo", start: 100, finish: 54 };
    }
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

test("retour de Noria · profil β46, quai, fret, itinéraire et livraison sans double paiement", async ({
  page,
}) => {
  test.setTimeout(210000);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  const key = (k: string) => page.keyboard.press(k);
  const click = (name: string) =>
    page.getByRole("button", { name, exact: true }).click();
  await nearNoria(page, true);
  const offer = page.locator(".bay-freight[data-noria]");
  await expect(page.locator(".berth-link[data-noria]")).toContainText("U");
  await key("KeyU");
  await expect(offer).toBeInViewport({ ratio: 1 });
  await expect(offer).toContainText("Filtres ioniques");
  await expect(page.locator(".bay-express")).toBeVisible();
  await click("Charger et décoller");
  await expect(page.locator(".objective strong")).toHaveText(
    "Relais des Échos",
  );
  await key("KeyN");
  await click("Radar local");
  await expect(page.locator(".cargo-contact.noria")).toHaveCount(1);
  await expect(page.locator(".cargo-contact")).toHaveCount(5);
  await page
    .locator(".waypoint")
    .filter({ hasText: "Balise des brumes" })
    .click();
  await key("KeyJ");
  await page
    .locator(".requests button")
    .filter({ hasText: "Noria → Échos" })
    .click();
  await expect(page.locator(".objective strong")).toHaveText(
    "Relais des Échos",
  );
  await page.locator(".freight-prompt.cruise").click();
  await expect(page.locator(".noria-radio")).toBeVisible({ timeout: 85000 });
  await page.locator(".berth-link").waitFor({ timeout: 100000 });
  await key("KeyU");
  await expect(offer).toContainText("À encaisser");
  await page.reload();
  await click("Reprendre le secteur");
  await click("Livrer la cargaison");
  await expect(page.locator(".bay-paid")).toContainText("+65 CR");
  await click("Voir le fret retour");
  await expect(offer).toContainText("Cristaux bruts");
  await expect(page.locator(".bay-banner")).toContainText("565 CR");
  await click("Décoller");
  await expect(page.locator(".account")).toContainText("565 CR");
  await expect(page.locator(".manifest .skip")).toHaveCount(0);
  expect(errors).toEqual([]);
});

test("au même sas, encaisser le pli puis la cargaison sans redécoller", async ({
  page,
}) => {
  await nearNoria(page, "both");
  await page.locator(".bay-express button").click();
  await expect(page.locator(".bay-paid")).toContainText("+45 CR");
  await page.getByRole("button", { name: "Autre livraison" }).click();
  await page.getByRole("button", { name: "Livrer la cargaison" }).click();
  await expect(page.locator(".bay-paid")).toContainText("+65 CR");
  await expect(page.locator(".bay-banner")).toContainText("610 CR");
  await page.getByRole("button", { name: "Voir le fret retour" }).click();
  await expect(page.locator(".bay-freight")).toContainText("Filtres ioniques");
});
