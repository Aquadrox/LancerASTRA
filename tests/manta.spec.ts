import { test, expect } from "@playwright/test";
test.use({ viewport: { width: 800, height: 500 } });
test("Manta · défi facultatif, reprise entre les vagues et extraction", async ({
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
  const toggle = page.locator(".manta-option"),
    risk = page.locator(".routecard").last();
  await expect(toggle).toBeInViewport({ ratio: 1 });
  await expect(toggle).toHaveAttribute("aria-pressed", "false");
  await expect(risk).toContainText("+165 CR");
  await expect(risk.locator(".threat")).toContainText("Menace 3/5");
  await toggle.click();
  await expect(risk).toContainText("+255 CR");
  await expect(risk.locator(".threat")).toContainText("Menace 4/5");
  await toggle.click();
  await expect(risk).not.toContainText("Manta");
  await toggle.click();
  await risk.click();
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
  await page.keyboard.press("Escape");
  await release();
  await click("Suspendre le vol");
  await click("Language · English");
  await page.reload();
  await click("Resume expedition");
  await expect(page.locator(".objective")).toContainText("Manta");
  await page.locator('[data-kind="manta"]').waitFor();
  await expect(page.locator(".enemy.manta")).toBeVisible();
  await hold();
  const extract = page.getByRole("button", { name: /Extract 255 CR/ });
  await extract.waitFor({ timeout: 70000 });
  await release();
  await expect(page.getByText(/Manta defeated · Bonus included/)).toBeVisible();
  await expect(page.locator(".stake")).toContainText("−204 CR");
  await extract.click();
  await expect(page.locator(".sector-log")).toContainText("Hull by sector");
  await expect(page.locator(".sector-log tbody tr")).toHaveCount(1);
  await expect(page.locator(".expedition")).toContainText("+255 CR");
  expect(errors).toEqual([]);
});
