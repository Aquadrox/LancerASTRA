import { expect, test } from "@playwright/test";

test.use({ viewport: { width: 800, height: 500 } });
test("sauver la sœur de Sol et reprendre l’escorte après suspension", async ({
  page,
}) => {
  test.setTimeout(245000);
  const errors: string[] = [];
  page.on("pageerror", (err) => errors.push(err.message));
  const click = (name: string) =>
    page.getByRole("button", { name, exact: true }).click();
  const press = (code: string) => page.keyboard.press(code);
  await page.goto("/?webgl");
  await click("Paramètres");
  await click("Éco");
  await click("Retour");
  await click("Secteur libre");
  await press("KeyF");
  await press("KeyV");
  await page.getByText("Livrer la cargaison").waitFor({ timeout: 65000 });
  await press("KeyF");
  await press("KeyB");
  await click("Escorter · +95 CR");
  await page.mouse.move(400, 250);
  await page.mouse.down();
  await expect(page.locator(".distress-call")).toContainText("Envoyer Iris", {
    timeout: 75000,
  });
  await press("KeyC");
  await expect(page.locator(".recall")).toBeVisible();
  await press("Escape");
  await page.mouse.up();
  await click("Suspendre le secteur");
  await page.reload();
  await click("Reprendre le secteur");
  await page.mouse.move(400, 250);
  await page.mouse.down();
  await expect(page.locator(".rescue-done")).toContainText("Pilote à bord", {
    timeout: 45000,
  });
  await expect(page.locator(".paid")).toContainText("+235 CR dont 100 de Sol", {
    timeout: 65000,
  });
  await page.mouse.up();
  await expect(page.locator(".account")).toContainText("305 CR");
  await press("Escape");
  await click("Suspendre le secteur");
  await page.reload();
  await click("Expédition");
  await click("Équipage");
  await click("Embarquer Sol");
  await expect(page.locator(".relay-brief")).toContainText(
    "Ma sœur est rentrée",
  );
  expect(errors).toEqual([]);
});
