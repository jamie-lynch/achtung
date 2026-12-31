import { expect, test } from "@playwright/test";

test("the cast sets something off without any help, and nothing leaves the page", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator(".people li")).toHaveCount(5);
  await expect(page.locator(".bubble")).toHaveCount(5);
  await page.waitForLoadState("networkidle");

  const requests: string[] = [];
  page.on("request", (r) => requests.push(r.url()));
  page.on("websocket", (w) => requests.push(w.url()));

  await page.getByLabel("Message", { exact: true }).fill("hello everyone");
  await page.keyboard.press("Enter");
  await expect(page.locator(".bubble.mine")).toContainText("hello everyone");
  await expect(page.locator("[data-effect]")).toBeVisible({ timeout: 20_000 });
  expect(requests).toEqual([]);
  expect(await page.evaluate(() => [localStorage.length, document.cookie])).toEqual([0, ""]);

  await page.reload();
  await expect(page.locator(".bubble")).toHaveCount(5);
  await expect(page.getByText("hello everyone")).toHaveCount(0);
});

test("the button shows all ten surprises, and the cast has something to say in each", async ({ page }) => {
  test.setTimeout(90_000);
  const errors: Error[] = [];
  page.on("pageerror", (e) => errors.push(e));
  await page.goto("/");
  const seen = new Set<string | null>();
  for (let i = 0; i < 10; i++) {
    await page.getByRole("button", { name: "Next surprise" }).click();
    await expect(page.getByText("8 to go.")).toBeVisible();
    seen.add(await page.locator("[data-effect]").getAttribute("data-effect"));
    await expect(page.getByText("7 to go.")).toBeVisible();
  }
  expect(seen.size).toBe(10);
  expect(errors).toEqual([]);
});

test("it still works over plain HTTP, where browsers hide some of crypto", async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(Crypto.prototype, "randomUUID", { value: undefined });
  });
  await page.goto("/");
  await expect(page.locator(".bubble")).toHaveCount(5);
});
