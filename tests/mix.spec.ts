import { test, expect } from "@playwright/test";

test.use({ viewport: { width: 800, height: 500 } });
test("mixage du cockpit au clavier, mode muet et impact visuel en défense", async ({
  page,
}) => {
  test.setTimeout(160000);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (msg) => {
    if (msg.text().includes("Son indisponible")) errors.push(msg.text());
  });
  const button = (name: string) =>
    page.getByRole("button", { name, exact: true });
  const slider = (name: string) =>
    page.getByRole("slider", { name, exact: true });
  const click = (name: string) => button(name).click();
  await page.goto("/?webgl");
  await click("Paramètres");
  await click("Éco");
  await click("Mixage audio");
  await expect(button("Retour")).toBeInViewport({ ratio: 1 });
  await expect(button("Équilibré")).toHaveAttribute("aria-pressed", "true");
  await click("Discret");
  await expect(slider("Alertes")).toHaveValue("46");
  await click("Priorité");
  await expect(slider("Alertes")).toHaveValue("100");
  await slider("Moteurs").press("ArrowRight");
  await expect(slider("Moteurs")).toHaveValue("39");
  await expect(button("Priorité")).toHaveAttribute("aria-pressed", "false");
  await slider("Armes").press("Home");
  await expect(button("Écouter · Armes")).toBeDisabled();
  await click("Écouter · Alertes");
  await click("Couper le son");
  await expect(button("Écouter · Alertes")).toBeDisabled();
  await page.keyboard.press("Escape");
  await expect(button("Mixage audio")).toBeVisible();
  await page.reload();
  await click("Paramètres");
  await click("Mixage audio");
  await expect(button("Activer le son")).toBeVisible();
  await expect(slider("Volume général")).toHaveValue("45");
  await expect(slider("Armes")).toHaveValue("0");
  await expect(slider("Moteurs")).toHaveValue("39");
  await click("Retour");
  await click("Retour");
  await click("Défense de Khepri");
  await page
    .locator('.sight [aria-label^="Impact bouclier"]')
    .waitFor({ state: "attached", timeout: 50000 });
  await page.keyboard.press("Escape");
  await click("Paramètres");
  await click("Mixage audio");
  await click("Activer le son");
  await click("Équilibré");
  await expect(slider("Moteurs")).toHaveValue("74");
  await expect(slider("Armes")).toHaveValue("80");
  await click("Écouter · Armes");
  await click("Retour");
  await click("Retour");
  await click("Reprendre");
  await expect(page.locator(".sight")).toBeVisible();
  expect(errors).toEqual([]);
});

test("la charge réelle du Lynx s’interrompt en pause et repart à la reprise", async ({
  page,
}) => {
  test.setTimeout(150000);
  // Record the Web Audio transitions, independently of the host sound card.
  await page.addInitScript(() => {
    const create = AudioContext.prototype.createOscillator;
    AudioContext.prototype.createOscillator = function () {
      const tone = create.call(this);
      const start = tone.start.bind(tone);
      tone.start = (when) => {
        if (tone.type === "triangle") {
          document.documentElement.dataset.beam = "active";
          tone.addEventListener("ended", () => {
            document.documentElement.dataset.beam = "stopped";
          });
        }
        start(when);
      };
      return tone;
    };
  });
  const click = (name: string) =>
    page.getByRole("button", { name, exact: true }).click();
  await page.goto("/?webgl");
  await click("Paramètres");
  await click("Éco");
  await click("Retour");
  await click("Expédition");
  await page.getByLabel("Graine", { exact: true }).fill("36721");
  await click("Préparer le vol");
  await page.locator(".gear").first().click();
  await page.locator(".routecard").nth(1).click();
  const active = () =>
    page
      .locator('html[data-beam="active"]')
      .waitFor({ state: "attached", timeout: 45000 });
  await active();
  await page.keyboard.press("Escape");
  await expect(page.locator("html")).toHaveAttribute("data-beam", "stopped");
  await click("Reprendre");
  await active();
  await expect(page.locator("html")).toHaveAttribute("data-beam", "stopped", {
    timeout: 40000,
  });
});

test("les passages suivent les moteurs, la pause et la priorité aux impacts", async ({
  page,
}) => {
  test.setTimeout(140000);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  // Observe only the filtered engine loops, independent of the output device.
  await page.addInitScript(() => {
    const create = AudioContext.prototype.createBufferSource;
    let active = 0,
      starts = 0;
    AudioContext.prototype.createBufferSource = function () {
      const source = create.call(this),
        start = source.start.bind(source),
        connect = source.connect.bind(source);
      let filtered = false;
      source.connect = function (
        destination: AudioNode,
        output?: number,
        input?: number,
      ) {
        if (
          destination instanceof BiquadFilterNode &&
          destination.type === "bandpass"
        )
          filtered = true;
        return connect(destination, output, input);
      } as typeof source.connect;
      source.start = (...args) => {
        if (source.loop && filtered) {
          const data = document.documentElement.dataset;
          data.passes = String(++starts);
          data.activePasses = String(++active);
          source.addEventListener("ended", () => {
            data.activePasses = String(--active);
          });
        }
        start(...args);
      };
      return source;
    };
    const target = AudioParam.prototype.setTargetAtTime;
    AudioParam.prototype.setTargetAtTime = function (value, time, constant) {
      if (value === 0.42 && constant === 0.016)
        document.documentElement.dataset.duck = "yes";
      return target.call(this, value, time, constant);
    };
  });
  const html = page.locator("html");
  const click = (name: string) =>
    page.getByRole("button", { name, exact: true }).click();
  await page.goto("/?webgl");
  await click("Paramètres");
  await click("Éco");
  await click("Mixage audio");
  await click("Écouter · Moteurs");
  await expect(html).toHaveAttribute("data-passes", "2");
  await expect(html).toHaveAttribute("data-active-passes", "0", {
    timeout: 12000,
  });
  await click("Retour");
  await click("Retour");
  await click("Défense de Khepri");
  await expect(html).toHaveAttribute("data-active-passes", /[12]/, {
    timeout: 45000,
  });
  await page.keyboard.press("Escape");
  await expect(html).toHaveAttribute("data-active-passes", "0");
  const starts = await html.getAttribute("data-passes");
  await click("Paramètres");
  await click("Mixage audio");
  await page
    .getByRole("slider", { name: "Moteurs", exact: true })
    .press("Home");
  await expect(
    page.getByRole("button", { name: "Écouter · Moteurs" }),
  ).toBeDisabled();
  await click("Retour");
  await click("Retour");
  await click("Reprendre");
  await expect(page.locator(".last-shooter")).toBeVisible({ timeout: 45000 });
  await expect(html).toHaveAttribute("data-duck", "yes");
  expect(await html.getAttribute("data-passes")).toBe(starts);
  expect(errors).toEqual([]);
});
