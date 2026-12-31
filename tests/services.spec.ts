import { test, expect } from "@playwright/test";
import { runnerImport } from "vite";

test.use({ viewport: { width: 800, height: 500 } });
test("services de Khepri · rapport suivi, fret, prime et départ au clavier personnalisé", async ({
  page,
}) => {
  test.setTimeout(110000);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  const {
    module: { data },
  } = await runnerImport<typeof import("./dockArrival")>(
    "./tests/dockArrival.ts",
  );
  const key = (code: string) => page.keyboard.press(code);
  const button = (name: string | RegExp) =>
    page.getByRole("button", { name, exact: typeof name === "string" });
  const primary = page.locator(".dock-prompt");
  const links = page.locator(".dock-links");
  await page.goto("/?webgl");
  await button("Paramètres").waitFor();
  await page.evaluate(
    (save) =>
      new Promise<void>((ok, fail) => {
        const r = indexedDB.open("lancer-astra", 1);
        r.onsuccess = () => {
          const db = r.result,
            tx = db.transaction("pilot", "readwrite");
          tx.objectStore("pilot").put(save, 1);
          tx.oncomplete = () => {
            db.close();
            ok();
          };
          tx.onabort = () => fail(tx.error);
        };
        r.onerror = () => fail(r.error);
      }),
    data,
  );
  await page.reload();
  await button("Reprendre le secteur").click();
  await expect(primary.locator("kbd")).toHaveText("H");
  await expect(primary).toContainText("La marée silencieuse");
  await expect(primary).toBeInViewport({ ratio: 1 });
  await expect(links).toContainText("Le courtier des brumes");
  await button("Hangar").click();
  await expect(page.locator(".journal nav [aria-pressed=true]")).toContainText(
    "Hangar",
  );
  await key("Escape");
  await button("Missions").click();
  await expect(page.locator(".journal nav [aria-pressed=true]")).toContainText(
    "Station",
  );
  await key("Escape");
  await key("KeyH");
  await expect(page.locator(".dispatch-detail h2")).toHaveText(
    "La marée silencieuse",
  );
  await expect(button("Réclamer · 80 CR")).toBeVisible();
  await key("Escape");
  await expect(page.locator(".account")).toContainText("0 CR");
  await key("KeyJ");
  await button(/Fret local/).click();
  await expect(button("Livrer la cargaison")).toBeVisible();
  await key("Escape");
  await button(/Livrer la cargaison/).click();
  await expect(page.locator(".account")).toContainText("85 CR");
  await expect(primary).toContainText("La marée silencieuse");
  await expect(links).toContainText("Choisir le destinataire");
  await expect(links).toContainText("Cellules pour Oris");
  await key("Escape");
  await button("Suspendre le secteur").click();
  await button("Language · English").click();
  await page.reload();
  await button("Resume free flight").click();
  await expect(primary).toContainText("Turn in report");
  await expect(links).toContainText("Cells for Oris");
  await button(/Choose recipient/).click();
  await button(/Send the evidence/).click();
  await expect(page.locator(".expbar")).toContainText("85 CR");
  await button("Confirm choice").click();
  await key("Escape");
  await expect(primary).toContainText("The Silent Tide");
  await key("KeyH");
  await expect(page.locator(".departure-link")).toHaveCount(0);
  await button("Claim · 80 CR").click();
  const course = page.locator(".departure-link");
  await expect(course).toContainText("Six Voices");
  await expect(course).toContainText("Gate · Lyr");
  await expect(course).toBeInViewport({ ratio: 1 });
  await key("Escape");
  await expect(course).toBeInViewport({ ratio: 1 });
  await key("KeyT");
  await expect(page.locator(".priorities .departure-route")).toContainText(
    "Gate · Lyr",
  );
  await key("Escape");
  await expect(page.locator(".account")).toContainText("420 CR");
  await expect(primary).toContainText("Cells for Oris");
  await button("Open dock").click();
  await expect(primary).toContainText("Accept and load");
  await key("KeyH");
  await expect(page.locator(".account")).toContainText("8/12");
  await expect(page.locator(".objective")).toContainText("Nacre Refinery");
  await expect(links).toHaveCount(0);
  expect(errors).toEqual([]);
});
