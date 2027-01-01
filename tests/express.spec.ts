import { test, expect } from "@playwright/test";
test.use({ viewport: { width: 800, height: 500 } });
test("pli express · détour, reprise, encaissement unique et abandon du retour", async ({
  page,
}) => {
  test.setTimeout(185000);
  page.setDefaultTimeout(85000);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  const click = (name: string) =>
    page.getByRole("button", { name, exact: true }).click();
  const key = (key: string) => page.keyboard.press(key);
  await page.goto("/?webgl");
  await click("Paramètres");
  await click("Éco");
  await click("Retour");
  await click("Secteur libre");
  await key("KeyK");
  await key("KeyK");
  const offer = page.locator(".bay-express");
  await expect(offer).toContainText("29 s");
  await expect(offer).toBeInViewport({ ratio: 1 });
  await click("Défier Ibis");
  await expect(page.locator(".launch")).toContainText("Guidage automatique");
  await key("Escape");
  await expect(page.locator('[data-traffic="ibis"]')).toHaveCount(1);
  await key("KeyN");
  await click("Radar local");
  await expect(page.locator(".cargo-contact")).toHaveCount(5);
  await click("Changer de cap · Portail · Oris");
  await key("KeyJ");
  await page
    .locator(".requests button")
    .filter({ hasText: "Pli express" })
    .click();
  await expect(page.locator(".objective")).toContainText("Docks du Levant");
  await page.locator(".freight-prompt.cruise").click();
  await page.locator(".berth-link").waitFor();
  await expect(page.locator(".express-clock")).toContainText(
    "Encaisser au sas",
  );
  await key("KeyK");
  await key("KeyK");
  await expect(offer).toContainText("Encaisser");
  const receipt = await offer.innerText();
  const amount = receipt.includes("+75 CR") ? "75 CR" : "45 CR";
  await page.reload();
  await click("Reprendre le secteur");
  await expect(offer).toHaveText(receipt, {
    timeout: 25000,
    useInnerText: true,
  });
  await click("Encaisser · +" + amount);
  await expect(page.locator(".bay-paid")).toContainText(amount);
  await page.reload();
  await click("Reprendre le secteur");
  await expect(offer).not.toContainText("Encaisser");
  await expect(page.locator(".bay-banner")).toContainText(amount);
  await click("Défier Ibis");
  await key("KeyN");
  await click("Abandonner le pli");
  await click("Confirmer l’abandon");
  await key("Escape");
  await expect(page.locator(".express-clock")).toHaveCount(0);
  await expect(page.locator(".account")).toContainText(amount);
  expect(errors).toEqual([]);
});
