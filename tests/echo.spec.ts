import { expect, test } from "@playwright/test";

test.use({ viewport: { width: 800, height: 500 } });
test("trianguler la cache de Lio, retrouver les relevés et le Rubis en stock", async ({
  page,
}) => {
  test.setTimeout(285000);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  const press = (code: string) => page.keyboard.press(code);
  const click = (name: string) =>
    page.getByRole("button", { name, exact: true }).click();
  const guide = async (name: RegExp) => {
    await page.keyboard.down("Space");
    await page.getByRole("button", { name }).waitFor({ timeout: 85000 });
    await page.keyboard.up("Space");
  };
  await page.goto("/?webgl");
  await click("Paramètres");
  await click("Éco");
  await click("Retour");
  await click("Secteur libre");
  await press("KeyF");
  await press("KeyV");
  await page.getByText("Suivre le signal").waitFor({ timeout: 45000 });
  await press("KeyC");
  await guide(/Fouiller l’épave/);
  await press("KeyF");
  await page.locator(".echo-task .distress").click();
  const goal = page.locator(".objective > strong");
  await expect(goal).toHaveText(/Balise/);
  const near = await goal.innerText();
  await press("Tab");
  await expect(goal).not.toHaveText(near);
  await guide(/Relever le signal/);
  await press("KeyF");
  await expect(page.locator(".echo-task")).toContainText("1/2");
  await press("Escape");
  await click("Suspendre le secteur");
  await page.reload();
  await click("Reprendre le secteur");
  await expect(goal).toHaveText(near);
  await press("KeyN");
  await page.locator(".waypoint").first().click();
  await press("KeyJ");
  await click("Équipage");
  const story = page.locator(".personal-log article");
  await expect(story).toContainText(near);
  await expect(story).toContainText("1/2");
  await click("Suivre le signal");
  await expect(goal).toHaveText(near);
  await expect(page.locator(".account")).toContainText("8/12");
  await guide(/Relever le signal/);
  await press("KeyF");
  await press("KeyB");
  await expect(page.locator(".survey-map")).toContainText("2/2");
  await press("KeyB");
  await guide(/Confier à Lio/);
  await expect(page.locator(".archive-choice")).toContainText("90 CR");
  await page.getByRole("button", { name: /Confier à Lio/ }).click();
  await expect(page.locator(".paid")).toContainText("Laser Rubis");
  await expect(page.locator(".account")).toContainText("8/12");
  await expect(page.locator(".echo-task")).toHaveCount(0);
  await press("Escape");
  await click("Suspendre le secteur");
  await page.reload();
  await click("Expédition");
  await click("Atelier");
  await expect(
    page.locator(".catalog button").filter({ hasText: "Rubis" }),
  ).toContainText("Stock × 1");
  await page.locator(".catalog button").filter({ hasText: "Rubis" }).click();
  await expect(page.locator(".fit-info")).toContainText("Incompatible");
  await expect(
    page.getByRole("button", { name: "Montage impossible" }),
  ).toBeDisabled();
  await expect(page.locator(".fit-info")).toContainText("Horizon M");
  expect(errors).toEqual([]);
});
