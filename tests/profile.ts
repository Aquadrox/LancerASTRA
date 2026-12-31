import type { Page } from "@playwright/test";
import type { Craft } from "../src/flight/fleet";
// These regression scenarios start with the required hulls already acquired.
// The first purchase from a clean profile is exercised in horizons.spec.ts.
export async function fleetProfile(page: Page, ships: Craft[], credits = 0) {
  await page.getByRole("button", { name: "Expédition", exact: true }).waitFor();
  await page.evaluate(
    async ({ ships, credits }) => {
      const db = await new Promise<IDBDatabase>((ok, fail) => {
        const r = indexedDB.open("lancer-astra", 1);
        r.onsuccess = () => ok(r.result);
        r.onerror = () => fail(r.error);
      });
      await new Promise<void>((ok, fail) => {
        const tx = db.transaction("pilot", "readwrite"),
          store = tx.objectStore("pilot"),
          read = store.get(1);
        read.onsuccess = () =>
          store.put(
            {
              ...read.result,
              legacy: {
                ships,
                credits,
                extracts: 0,
                wins: 0,
                ranks: [0, 0, 0, 0, 0],
              },
            },
            1,
          );
        tx.oncomplete = () => ok();
        tx.onabort = () => fail(tx.error);
      });
      db.close();
    },
    { ships, credits },
  );
  await page.reload();
}
