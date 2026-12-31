import { test, expect } from "@playwright/test";
test.use({ viewport: { width: 800, height: 500 } });

test("les six voix · les relevés préparent le saut suivant et restent acquis après un détour", async ({
  page,
}) => {
  test.setTimeout(220000);
  page.setDefaultTimeout(52000);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  const key = (code: string) => page.keyboard.press(code);
  const button = (name: string | RegExp) =>
    page.getByRole("button", { name, exact: typeof name === "string" });
  const arrive = async () => {
    await page.locator(".freight-prompt.cruise").click();
    await page.locator(".freight-prompt.ready").click();
  };
  await page.goto("/?webgl");
  await button("Language · English").click();
  await button("Settings").click();
  await button("Eco").click();
  await button("Back").click();
  await button("Free flight").click();
  await key("KeyJ");
  await expect(button("Escort Mira")).toBeInViewport();
  await expect(page.locator(".decision").first()).toContainText(
    "League -2 → -2",
  );
  await button(/Six Voices/).click();
  await button("Accept mission").click();
  await button("Track and plot course").click();
  await expect(page.locator(".objective")).toContainText("Tidal wave");
  await arrive();
  await expect(page.locator(".objective")).toContainText("Gate · Lyr");
  await key("KeyJ");
  await expect(page.locator(".survey-progress")).toContainText("1/6");
  await expect(page.locator(".survey-progress [aria-current]")).toHaveText(
    "Lyr",
  );
  await button(/^Discoveries/).click();
  const solis = page.locator(".findings article").filter({ hasText: "Solis" });
  await expect(solis).toContainText("Khepri → Lyr → Solis");
  await solis.getByRole("button").click();
  await arrive();
  await expect(page.locator(".objective")).toContainText("Gate · Solis");
  await key("Escape");
  await button("Suspend free flight").click();
  await button("Langue · Français").click();
  await page.reload();
  await button("Reprendre le secteur").click();
  await arrive();
  await expect(page.locator(".objective")).toContainText("Jet de plasma");
  await arrive();
  await key("KeyJ");
  await expect(page.locator(".dispatch-detail")).toContainText("Les six voix");
  await expect(page.locator(".survey-progress")).toContainText("2/6");
  await button("Suivre et tracer le cap").click();
  await expect(page.locator(".objective")).toContainText("Portail · Lyr");
  expect(errors).toEqual([]);
});
