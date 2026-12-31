import { expect, test, type Page } from "@playwright/test";

const EIGHT_WORDS = "please carry on as though nothing has happened";
const say = async (page: Page, text: string) => {
  await page.getByLabel("Message", { exact: true }).fill(text);
  await page.keyboard.press("Enter");
};
const css = (page: Page, property: string) =>
  page.locator(".bubble").last().evaluate((el, p) => getComputedStyle(el).getPropertyValue(p), property);

/** What each surprise should look like to somebody in the room. */
const checks: Record<string, (a: Page, b: Page, c: Page) => Promise<void>> = {
  "upside-down": async (a) => expect.poll(() => css(a, "rotate")).toBe("180deg"),
  "vowel-thief": async (_, b) => expect(b.locator(".bubble p").last()).toHaveText("pls crry n s thgh nthng hs hppnd"),
  echo: async (_, b) => {
    // One message sent since it started, so a second has to be an echo. Counted
    // from the notice, because older messages may still be vanishing.
    const since = b.locator('.notice:has-text("Acht! Echo") ~ .bubble');
    await expect(since).toHaveCount(2);
  },
  whisper: async (a, b, c) => {
    await expect(a.locator(".bubble").last()).toContainText(/Only .+ heard this/);
    const heard = (p: Page) => p.getByText("Only you heard this").count();
    await expect.poll(async () => (await heard(b)) + (await heard(c))).toBe(1);
  },
  vanish: async (_, b) => {
    const blink = b.locator(".vanishing");
    await expect(blink).toHaveCount(1);
    await expect(blink).toHaveCount(0, { timeout: 10_000 });
  },
  gravity: async (_, b) => {
    // Settled near the floor, not hanging above it.
    const gap = () =>
      b.locator(".pile").evaluate((pile) => {
        const floor = pile.getBoundingClientRect().bottom;
        return floor - Math.max(...[...pile.children].map((c) => c.getBoundingClientRect().bottom));
      });
    await expect.poll(async () => Math.abs(await gap())).toBeLessThan(12);
    // Nothing pokes through the walls, whatever angle it came to rest at.
    const poking = () =>
      b.locator(".pile").evaluate((pile) => {
        const walls = pile.getBoundingClientRect();
        return [...pile.children].filter((c) => {
          const { left, right, bottom } = c.getBoundingClientRect();
          return left < walls.left - 6 || right > walls.right + 6 || bottom > walls.bottom + 6;
        }).length;
      });
    await expect.poll(poking).toBe(0);
  },
  "eight-words": async (a) => {
    await say(a, "far too short");
    await expect(a.getByText("That was 3 words.")).toBeVisible();
    await expect(a.getByLabel("Message", { exact: true })).toHaveValue("far too short");
  },
  "time-slip": async (_, b) => expect(b.locator("time").last()).toHaveText(/\d+ \w+ \d{3,4}, \d\d:\d\d/),
  guest: async (_, b) => {
    await expect(b.getByRole("listitem").filter({ hasText: "Mr Acht" })).toBeVisible();
    await expect(b.locator(".bubble b").filter({ hasText: "Mr Acht" })).toBeVisible();
  },
  rainbow: async (_, b) => expect.poll(() => css(b, "animation-name")).toBe("rainbow"),
};

test("three people chat until every surprise has gone off", async ({ browser }, { repeatEachIndex, retry }) => {
  test.setTimeout(120_000);
  const people = await Promise.all([1, 2, 3].map(async () => (await browser.newContext()).newPage()));
  const [a, b, c] = people as [Page, Page, Page];
  const errors: Error[] = [];
  for (const page of people) {
    page.on("pageerror", (e) => errors.push(e));
    await page.goto(`/r/everything-${repeatEachIndex}-${retry}`);
  }
  for (const page of people) await expect(page.locator(".people li")).toHaveCount(3);

  const seen = new Set<string>();
  for (let cycle = 0; cycle < 10; cycle++) {
    for (let i = 0; i < 8; i++) {
      await say(people[i % 3]!, `an ordinary message, number ${i + 1}`);
      const left = 7 - i;
      if (left) await expect(a.getByText(`${left} message${left > 1 ? "s" : ""} until`)).toBeVisible();
    }
    await expect(a.locator("[data-effect]")).toBeVisible();
    const id = (await a.locator("[data-effect]").getAttribute("data-effect"))!;
    seen.add(id);
    await say(a, EIGHT_WORDS);
    await expect(b.getByText("7 to go.")).toBeVisible();
    await test.step(id, () => checks[id]!(a, b, c));
    for (let i = 1; i < 8; i++) {
      await say(people[i % 3]!, EIGHT_WORDS);
      if (i < 7) await expect(a.getByText(`${7 - i} to go.`)).toBeVisible();
    }
    await expect(a.locator("[data-effect]")).toHaveCount(0);
  }
  expect([...seen].sort()).toEqual(Object.keys(checks).sort());
  expect(errors).toEqual([]);
});

test("you keep your name when you come back, until you ask for another", async ({ page }) => {
  const me = page.locator(".people li").filter({ hasText: "(you)" });
  await page.goto("/r/names");
  const before = await me.textContent();
  await page.reload();
  await expect(me).toHaveText(before!);
  await page.getByRole("button", { name: "New name" }).click();
  await expect(me).not.toHaveText(before!);
});
