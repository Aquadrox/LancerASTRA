import { test, expect } from "@playwright/test";

test.use({ viewport: { width: 800, height: 500 } });
test("équipage · retrouver la liaison et les commandes sans accepter de contrat", async ({
  page,
}) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  const click = (name: string) =>
    page.getByRole("button", { name, exact: true }).click();
  const key = (code: string) => page.keyboard.press(code);
  const profile = page.locator(".personal-log");
  const entry = profile.locator("article");
  const pick = (name: string) =>
    profile.locator(".requests button").filter({ hasText: name }).click();
  await page.goto("/?webgl");
  await click("Paramètres");
  await click("Éco");
  await click("Retour");
  await click("Commandes");
  await click("Amarrage");
  await key("KeyH");
  await click("Retour");
  await click("Secteur libre");
  await key("KeyJ");
  await click("Équipage");
  await expect(profile.locator(".requests button")).toHaveCount(5);
  await expect(entry.locator("kbd")).toHaveText("H");
  await expect(entry).toContainText("Prérequis");
  await expect(entry.locator("button")).toBeInViewport({ ratio: 1 });
  await pick("Pax");
  await expect(entry).toContainText("extraction");
  await pick("Noor");
  await expect(entry).toContainText("Horizon M");
  await pick("Lio");
  await expect(entry).toContainText("signal de détresse");
  await pick("Sol");
  await click("Ouvrir le marché et les contrats");
  await expect(page.locator(".deals")).toBeVisible();
  await key("Escape");
  await expect(page.locator(".dock-prompt")).toContainText(
    "Accepter et charger",
  );
  await key("KeyH");
  await key("KeyN");
  await page.locator(".waypoint").first().click();
  await key("KeyJ");
  await click("Équipage");
  await expect(entry).toContainText("Raffinerie de Nacre");
  await click("Reprendre la liaison");
  await expect(page.locator(".objective")).toContainText("Raffinerie de Nacre");
  await expect(page.locator(".freight-prompt.cruise")).toHaveAttribute(
    "aria-pressed",
    "false",
  );
  await key("Escape");
  await click("Suspendre le secteur");
  await click("Language · English");
  await page.reload();
  await click("Resume free flight");
  await expect(page.locator(".account")).toContainText("8/12");
  await key("KeyJ");
  await click("Crew");
  await expect(entry).toContainText("Nacre Refinery");
  await expect(entry).toContainText("Deliver cargo");
  await expect(entry.locator("kbd")).toHaveText("H");
  await expect(profile.locator(".requests button").last()).toBeInViewport({
    ratio: 1,
  });
  expect(errors).toEqual([]);
});
