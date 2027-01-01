import { test, expect, type Page } from "@playwright/test";
test.use({ viewport: { width: 800, height: 500 } });
async function callTessa(page: Page) {
  page.setDefaultTimeout(45000);
  const click = (name: string) =>
    page.getByRole("button", { name, exact: true }).click();
  await page.goto("/?webgl");
  await click("Paramètres");
  await click("Éco");
  await click("Retour");
  await click("Secteur libre");
  await page.locator(".objective").waitFor();
  await page.keyboard.press("Escape");
  await click("Suspendre le secteur");
  // Place the pilot at the mine during the 90-second blockade.
  await page.evaluate(async () => {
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
        d.sector.flight.nav = { system: "oris", index: 2, seed: 414 };
        d.sector.pos = [395, 85, 850];
        d.sector.vel = [0, 0, 0];
        store.put(d, 1);
      };
      tx.oncomplete = () => ok();
      tx.onabort = () => fail(tx.error);
    });
    db.close();
  });
  await page.reload();
  await click("Reprendre le secteur");
  await click("Forcer le blocus · 6 minerais en danger");
  await page.keyboard.press("KeyC");
  const dialog = page.getByRole("dialog");
  await expect(dialog).toContainText("Veilleurs +1 → 3");
  await expect(dialog).toContainText("Déliés -1 → -1");
  await expect(dialog).toContainText("90 CR à l’arrivée");
  await expect(dialog).toContainText("120 CR à l’arrivée");
  return click;
}
test("blocus · refuser, suspendre Vesper, reprendre et protéger le passage", async ({
  page,
}) => {
  test.setTimeout(180000);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  const click = await callTessa(page);
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await page.keyboard.press("KeyC");
  await click("Intercepter la patrouille");
  await page.locator(".seizure").waitFor();
  await page.keyboard.press("Escape");
  await click("Suspendre le vol");
  await page.reload();
  await page
    .getByRole("button", { name: "Reprendre l’interception", exact: true })
    .waitFor();
  await expect(page.getByText("Reprendre le secteur")).toHaveCount(0);
  await click("Reprendre l’interception");
  await page.locator(".weapons").waitFor();
  await page.keyboard.down("Space");
  await page.mouse.move(400, 250);
  await page.mouse.down();
  await page.locator(".brief.result").waitFor();
  await page.mouse.up();
  await page.keyboard.up("Space");
  await expect(page.locator(".brief.result")).toContainText("Passage sécurisé");
  await expect(page.locator(".brief.result")).toContainText("Veilleurs +1 → 3");
  await click("Retour au secteur");
  await page.keyboard.press("KeyC");
  await expect(page.locator(".objective")).toContainText("Tessa à l’abri");
  await expect(page.locator("body")).not.toContainText("Blocus · Patrouille");
  await expect(page.locator(".account")).toContainText("500 CR");
  expect(errors).toEqual([]);
});
test("blocus · le second appel choisit le brouillage", async ({ page }) => {
  await callTessa(page);
  await page.keyboard.press("KeyC");
  await expect(page.locator(".objective")).toContainText("155 m");
  await expect(page.locator(".manifest")).toContainText("90 CR à l’arrivée", {
    timeout: 60000,
  });
});
