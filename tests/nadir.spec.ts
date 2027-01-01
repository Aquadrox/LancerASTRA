import { test, expect } from "@playwright/test";
test.use({ viewport: { width: 800, height: 500 } });
test("Nadir · défi facultatif, reprise pendant le repli et extraction", async ({
  page,
}) => {
  test.setTimeout(195000);
  page.setDefaultTimeout(45000);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  const click = (name: string) =>
    page.getByRole("button", { name, exact: true }).click();
  await page.goto("/?webgl");
  await click("Paramètres");
  await click("Éco");
  await click("Retour");
  await click("Expédition");
  await page.getByLabel("Graine", { exact: true }).fill("123");
  await click("Préparer le vol");
  await page.locator(".gear").first().click();
  const toggle = page.locator(".nadir-option"),
    patrol = page.locator(".routecard").first();
  await expect(toggle).toBeInViewport({ ratio: 1 });
  await expect(toggle).toHaveAttribute("aria-pressed", "false");
  await expect(patrol).toContainText("+100 CR");
  await expect(patrol.locator(".threat")).toContainText("Menace 1/5");
  await toggle.click();
  await expect(patrol).toContainText("+250 CR");
  await expect(patrol.locator(".threat")).toContainText("Menace 3/5");
  await toggle.click();
  await expect(patrol).not.toContainText("Nadir");
  await toggle.click();
  await page.locator(".manta-option").click();
  await expect(toggle).toHaveAttribute("aria-pressed", "false");
  await toggle.click();
  await expect(page.locator(".routecard").last()).toContainText("+165 CR");
  await patrol.click();
  const hold = async () => {
    await page.keyboard.down("Space");
    await page.mouse.move(400, 250);
    await page.mouse.down();
  };
  const release = async () => {
    await page.mouse.up();
    await page.keyboard.up("Space");
  };
  await hold();
  await page.locator('[data-kind="arrival"]').waitFor();
  await page.locator('[data-nadir="salvo"]').waitFor();
  await page.locator('[data-nadir="escort"]').waitFor();
  await page.keyboard.press("Escape");
  await release();
  await click("Suspendre le vol");
  await click("Language · English");
  await page.reload();
  await click("Resume expedition");
  await expect(page.locator(".objective")).toContainText("Nadir");
  await hold();
  await page.locator('[data-nadir="laser"]').waitFor();
  await page.locator('[data-kind="charge"]').waitFor();
  await expect(page.locator(".objective")).toContainText("Phase 2");
  const extract = page.getByRole("button", { name: /Extract 250 CR/ });
  await extract.waitFor({ timeout: 70000 });
  await release();
  await expect(page.getByText(/Nadir defeated · Bonus included/)).toBeVisible();
  await extract.click();
  await expect(page.locator(".expedition")).toContainText("+250 CR");
  expect(errors).toEqual([]);
});
