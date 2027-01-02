import { test, expect } from "@playwright/test";
test.use({ viewport: { width: 800, height: 500 } });
test("Le Voile · passage caché, comparaison, suivi de mission et reprise vers Solis", async ({
  page,
}) => {
  test.setTimeout(200000);
  page.setDefaultTimeout(40000);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  const key = (code: string) => page.keyboard.press(code);
  const click = (name: string) =>
    page.getByRole("button", { name, exact: true }).click();
  await page.goto("/?webgl");
  await click("Paramètres");
  await click("Éco");
  await click("Retour");
  await click("Secteur libre");
  const approach = async (z: number) => {
    await page.locator(".objective").waitFor();
    await key("Escape");
    await click("Suspendre le secteur");
    await page.evaluate(async (z) => {
      const db = await new Promise<IDBDatabase>((ok, fail) => {
        const r = indexedDB.open("lancer-astra", 1);
        r.onsuccess = () => ok(r.result);
        r.onerror = () => fail(r.error);
      });
      await new Promise<void>((ok, fail) => {
        const tx = db.transaction("pilot", "readwrite"),
          store = tx.objectStore("pilot"),
          read = store.get(1);
        read.onsuccess = () => {
          const d = read.result;
          d.legacy = {
            ships: [],
            missions: { active: [7], pin: 7, done: [] },
            credits: 500,
            ranks: [0, 0, 0, 0, 0],
            wins: 0,
            extracts: 0,
            network: {
              seed: 414,
              watch: 2,
              rebels: 0,
              elapsed: 100,
              supply: 1,
              ore: 12,
            },
          };
          d.sector.flight.nav = { system: "voile", index: 4, seed: 414 };
          d.sector.pos = [11900, 3200, z];
          d.sector.vel = [0, 0, 0];
          store.put(d, 1);
        };
        tx.oncomplete = () => ok();
        tx.onabort = () => fail(tx.error);
      });
      db.close();
    }, z);

    await page.reload();
    await click("Reprendre le secteur");
    await page.locator(".objective").waitFor();
  };
  const detail = page.locator(".dispatch-detail"),
    chart = page.locator(".chart-itinerary");
  const publicPath = "Le Voile → Oris → Khepri → Lyr → Solis";
  await approach(10900);
  await key("KeyJ");
  await expect(detail).toContainText(publicPath);
  await expect(page.locator(".course-picker")).toHaveCount(0);
  await page.getByRole("button", { name: /^Découvertes/ }).click();
  const planner = page.locator(".station-planner");
  await planner.locator("select").selectOption("solar");
  await expect(planner).toContainText("4 sauts");
  await expect(page.locator(".course-picker")).toHaveCount(0);
  await key("KeyJ");
  await approach(11100);
  await key("KeyJ");
  await expect(detail).toContainText("Four solaire");
  await click("Trou de ver · 1 saut");
  await expect(detail).toContainText("Le Voile → Solis");
  await click("Portes · 4 sauts");
  await click("Suivre et tracer le cap");
  await expect(page.locator(".objective")).toContainText("Portail · Oris");
  await key("KeyN");
  await page.getByRole("button", { name: "Solis", exact: true }).focus();
  await expect(chart).toContainText(publicPath);
  await key("KeyN");
  await key("KeyJ");
  await click("Trou de ver · 1 saut");
  await click("Suivre et tracer le cap");
  await expect(page.locator(".objective")).toContainText("Trou de ver · Solis");
  await key("Escape");
  await click("Suspendre le secteur");
  await page.reload();
  await click("Reprendre le secteur");
  await key("KeyN");
  await expect(chart).toContainText("Le Voile → Solis");
  await click("Solis");
  await page.locator(".freight-prompt.cruise").click();
  await page.locator(".freight-prompt.ready").click();
  await expect(page.locator(".objective")).toContainText("Jet de plasma");
  expect(errors).toEqual([]);
});
