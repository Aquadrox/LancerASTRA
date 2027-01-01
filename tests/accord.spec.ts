import { expect, test } from "@playwright/test";
test.use({ viewport: { width: 800, height: 500 } });
test("accord d’Oris · comparer, signer, reprendre la délégation et négocier à Lyr", async ({
  page,
}) => {
  test.setTimeout(270000);
  page.setDefaultTimeout(60000);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  const click = (name: string) =>
    page.getByRole("button", { name, exact: true }).click();
  const key = (code: string) => page.keyboard.press(code);
  const guide = async () => {
    await page.locator(".freight-prompt.cruise").click();
    await page.locator(".freight-prompt.ready").waitFor();
  };
  const factions = async () => {
    await key("KeyJ");
    await click("Factions");
  };
  const jump = async () => {
    await guide();
    await key("KeyF");
  };
  const accord = page.locator(".accord");
  await page.goto("/?webgl");
  await click("Paramètres");
  await click("Éco");
  await click("Retour");
  await click("Secteur libre");
  await factions();
  await click("Cap sur Mines d’Oris");
  await jump();
  await guide();
  await factions();
  await accord.locator('[data-side="watch"]').click();
  await expect(accord).toContainText("Veilleurs 0 → +2");
  await accord.locator('[data-side="rebels"]').click();
  await expect(accord).toContainText("Déliés 0 → +2");
  await expect(accord).toContainText("Minerai bloqué");
  const fits = await accord.evaluate((panel) => {
    const box = panel.getBoundingClientRect();
    const title = panel.querySelector("h2")!.getBoundingClientRect();
    const action = panel.querySelector(".take-job")!.getBoundingClientRect();
    return (
      title.top >= box.top &&
      box.right <= window.innerWidth &&
      action.bottom <= window.innerHeight &&
      panel.scrollWidth <= panel.clientWidth
    );
  });
  expect(fits).toBe(true);
  await key("Escape");
  await factions();
  await expect(accord).not.toContainText("Signé");
  await accord.locator('[data-side="rebels"]').click();
  await click("Signer avec les Déliés");
  await expect(accord).toContainText("Signé");
  await click("Embarquer la délégation");
  await expect(page.locator(".manifest")).toContainText("Délégation → Lyr");
  await key("Escape");
  await click("Suspendre le secteur");
  await page.reload();
  await click("Reprendre le secteur");
  await factions();
  await expect(accord).toContainText("Délégation à bord");
  await click("Cap sur Observatoire de Lyr");
  await jump();
  await jump();
  await guide();
  await expect(page.locator(".freight-prompt.ready")).toContainText(
    "Réconcilier les factions",
  );
  await key("KeyF");
  await key("KeyN");
  await expect(page.locator(".atlas-info")).toContainText("Trêve négociée");
  await expect(page.locator(".atlas-info")).toContainText(
    "Veilleurs 0 · Déliés 0",
  );
  expect(errors).toEqual([]);
});
