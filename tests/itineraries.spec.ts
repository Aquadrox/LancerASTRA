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
  const approach = async (z: number | "mist") => {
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
            scans: ["voile"],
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
          d.settings.muted = true;
          d.settings.stable = z === "mist";
          // Keep the Prism marker above the cockpit while facing the echo.
          const roll = Math.atan2(1700, -1000);
          d.sector.q = [0, 0, Math.sin(roll / 2), Math.cos(roll / 2)];
          d.sector.spin = [0, 0, 0];
          d.sector.flight.throttle = 0;
          if (z === "mist") {
            d.sector.flight.nav.index = 2;
            d.sector.pos = [-1650, 1280, -5430];
            // Aim at the beacon, across the clear gap behind the first bank.
            const yaw = Math.atan2(1170, 6365) / 2;
            const pitch = Math.atan2(1125, Math.hypot(1170, 6365)) / 2;
            const c = Math.cos,
              s = Math.sin;
            d.sector.q = [
              c(yaw) * s(pitch),
              s(yaw) * c(pitch),
              -s(yaw) * s(pitch),
              c(yaw) * c(pitch),
            ];
          } else d.sector.pos = [11900, 3200, z];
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
  await approach("mist");
  const penalty = page.locator(".mist-loss");
  await expect(penalty).toContainText("−80%");
  const ring = await page.locator(".sight").boundingBox();
  const distance = await page.locator(".target span").boundingBox();
  expect(distance!.x).toBeGreaterThan(ring!.x + ring!.width);
  await key("KeyL");
  await page.locator('[data-drive="locked"]').waitFor();
  await penalty.waitFor({ state: "hidden" });
  await key("KeyS");
  await expect(page.locator(".objective")).toContainText("Balise des brumes");
  await approach(10900);
  const echo = page.locator(".echo-bearing");
  await expect(
    echo.getByRole("meter", { name: "Intensité de l’écho" }),
  ).toHaveAttribute("aria-valuenow", "5");
  await expect(echo).toContainText("Stable · Devant");
  await expect(echo).not.toContainText(/Solis|[0-9]/);
  const compass = await echo.boundingBox();
  const range = await page.locator(".target span").boundingBox();
  expect(compass!.x + compass!.width).toBeLessThan(range!.x);
  await key("KeyL");
  const drive = await page.locator('[data-drive="charging"]').boundingBox();
  const marker = await page.locator(".target").boundingBox();
  expect(marker!.y).toBeGreaterThan(drive!.y + drive!.height);
  await key("KeyL");
  await key("KeyN");
  await click("Radar local");
  await expect(page.locator(".local-chart")).toBeVisible();
  await expect(page.locator(".local-chart .fold")).toHaveCount(0);
  const banks = page.locator(".mist-banks > g");
  await expect(banks).toHaveCount(6);
  await expect(page.locator(".mist-label")).toHaveText(/Brume ionisée/);
  const rim = banks.first().locator("ellipse").first();
  const normal = Number(await rim.getAttribute("rx"));
  await click("×10");
  expect(Number(await rim.getAttribute("rx"))).toBeCloseTo(normal * 10);
  await click("×10");
  await key("KeyN");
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
  await expect(echo).toHaveCount(0);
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
