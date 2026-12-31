import { test, expect } from "@playwright/test";
test.use({ viewport: { width: 800, height: 500 } });
test("embarquer Noor et retrouver son bonus en vol", async ({ page }) => {
  test.setTimeout(110000);
  const errors: string[] = [];
  page.on("pageerror", (err) => errors.push(err.message));
  const click = (name: string) =>
    page.getByRole("button", { name, exact: true }).click();
  await page.goto("/?webgl");
  await click("Paramètres");
  await click("Éco");
  await click("Retour");
  await click("Expédition");
  await click("Équipage");
  await expect(page.locator(".crew-goal")).toHaveCount(4);
  await click("Embarquer Noor");
  await expect(page.locator(".assigned")).toContainText("Noor");
  await expect(page.locator(".relay-brief")).toContainText("Horizon M");
  await page.keyboard.press("Escape");
  await expect(page.locator(".bay-tools")).toContainText("Équipage · Noor");
  await page.reload();
  await click("Expédition");
  await click("Équipage · Noor");
  await click("Retour au hangar");
  await click("Préparer le vol");
  await expect(page.locator(".cargo")).toContainText("Noor");
  await page.locator(".gear").first().click();
  await expect(page.locator(".routecard").last()).toContainText(
    "Journal du relais",
  );
  await page.locator(".routecard").first().click();
  await expect(page.locator(".hud")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.getByText(/Noor · \+8 de coque/)).toBeVisible();
  expect(errors).toEqual([]);
});
