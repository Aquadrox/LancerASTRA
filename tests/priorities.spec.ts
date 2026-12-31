import { test, expect } from "@playwright/test";
test.use({ viewport: { width: 800, height: 500 } });
test("objectifs concurrents · deux missions, fret et prime avec reprise bilingue", async ({
  page,
}) => {
  test.setTimeout(150000);
  page.setDefaultTimeout(45000);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  const key = (code: string) => page.keyboard.press(code);
  const click = (name: RegExp | string) =>
    page.getByRole("button", { name, exact: typeof name === "string" }).click();
  const rows = page.locator(".priority-list button");
  const hud = page.locator(".mission-controls");
  const objective = page.locator(".objective");
  await page.goto("/?webgl");
  await click("Paramètres");
  await click("Éco");
  await click("Retour");
  await click("Commandes");
  await click("Changer d’objectif");
  await key("KeyG");
  await click("Retour");
  await click("Secteur libre");
  await key("KeyJ");
  for (const title of [/La marée silencieuse/, /Les six voix/]) {
    await click(title);
    await click("Accepter la mission");
    await click(/^Station [0-9]/);
  }
  await click(/Le courtier des brumes/);
  await click("Prendre la prime");
  await key("KeyN");
  await click(/Liaison Khepri/);
  await key("KeyF");
  await expect(page.locator(".account")).toContainText("8/12");
  await expect(hud).toContainText("G");
  await key("KeyG");
  await expect(rows).toHaveCount(4);
  await expect(rows.nth(2)).toBeFocused();
  await expect(rows.last()).toContainText("2 sauts");
  await expect(rows.last()).toContainText("Vide ta soute");
  await expect(rows.last()).toBeInViewport({ ratio: 1 });
  await key("ArrowDown");
  await expect(rows.last()).toBeFocused();
  await key("Escape");
  await expect(objective).toContainText("Raffinerie de Nacre");
  await click("Changer d’objectif");
  await key("Home");
  await key("Enter");
  await expect(objective).toContainText("Onde de marée");
  await expect(hud).toContainText("Analyser");
  await page.locator(".freight-prompt.cruise").click();
  await page.locator(".freight-prompt.ready").click();
  await expect(objective).toContainText("Station Khepri");
  await key("KeyG");
  await click(/Le courtier des brumes/);
  await expect(objective).toContainText("Cap sur Le Voile");
  await key("KeyG");
  await click(/Fret local/);
  await expect(objective).toContainText("Raffinerie de Nacre");
  await key("Escape");
  await click("Suspendre le secteur");
  await click("Language · English");
  await page.reload();
  await click("Resume free flight");
  await key("KeyG");
  await expect(rows).toHaveCount(4);
  await expect(page.locator(".priority-list [aria-current]")).toContainText(
    "Local freight",
  );
  await click(/Six Voices/);
  await expect(objective).toContainText("Gate · Lyr");
  await key("KeyJ");
  await expect(page.locator(".survey-progress")).toContainText("1/6");
  await key("KeyJ");
  await key("KeyG");
  await click(/Local freight/);
  await key("KeyJ");
  await expect(page.locator(".dispatch-detail")).toContainText(
    "Nacre Refinery",
  );
  await key("KeyJ");
  await expect(page.locator(".account")).toContainText("8/12");
  expect(errors).toEqual([]);
});
