import { expect, test, type Page } from "@playwright/test";

const cards = (page: Page) => page.locator("article.user-card");
const cardNames = (page: Page) => page.locator(".user-card__name");
const sidebar = (page: Page) => page.locator("aside.user-directory__sidebar");

/**
 * Waits for real results. After a filter/sort change the previous results stay on screen as placeholder
 * data (results container has aria-busy="true") until the new ones arrive, so visible cards alone aren't enough.
 */
async function waitForCards(page: Page) {
  await expect(cards(page).first()).toBeVisible();
  await expect(page.locator(".user-directory__results")).not.toHaveAttribute("aria-busy", "true");
}

test.describe("User directory", () => {
  test("loads the first page of users with a total count", async ({ page }) => {
    await page.goto("/");
    await expect(page.getByRole("heading", { name: "User Directory" })).toBeVisible();
    await expect(page.locator(".user-directory__subtitle")).toHaveText(/^[\d,]+ people$/);
    await waitForCards(page);
    expect(await cards(page).count()).toBeGreaterThan(0);
  });

  test("search filters by name and syncs to the URL", async ({ page }) => {
    await page.goto("/");
    await waitForCards(page);

    const firstName = (await cardNames(page).first().innerText()).split(" ")[0]!;
    await page.getByRole("searchbox", { name: /search by first or last name/i }).fill(firstName);

    await expect(page).toHaveURL(new RegExp(`[?&]q=${encodeURIComponent(firstName)}`));
    await waitForCards(page);
    await expect
      .poll(async () => {
        const names = await cardNames(page).allInnerTexts();
        return names.length > 0 && names.every((name) => name.toLowerCase().includes(firstName.toLowerCase()));
      })
      .toBe(true);
  });

  test("a search with no matches shows the empty state", async ({ page }) => {
    await page.goto("/?q=zzzzqqqxxnomatch");
    await expect(page.getByText("No users found")).toBeVisible();
  });

  test("nationality facet filters results, shows a chip, and clear all resets", async ({ page }) => {
    await page.goto("/");
    await waitForCards(page);

    const nationalityGroup = sidebar(page).locator("fieldset", { has: page.getByText("Nationality", { exact: true }) });
    const firstOption = nationalityGroup.locator(".facet-group__option").first();
    const nationality = await firstOption.locator(".facet-group__value").innerText();
    const expectedCount = Number(await firstOption.locator(".facet-group__count").innerText());

    // Controlled by URL state, so it flips a render after the click: assert with retry instead of .check().
    const checkbox = firstOption.locator("input[type=checkbox]");
    await checkbox.click();
    await expect(checkbox).toBeChecked();

    await expect(page).toHaveURL(/[?&]nationality=/);
    await expect(page.getByRole("button", { name: `Remove ${nationality} filter` })).toBeVisible();
    await expect(page.locator(".user-directory__subtitle")).toHaveText(`${expectedCount.toLocaleString()} people`);
    for (const value of await page.locator(".user-card__nationality").allInnerTexts()) {
      expect(value).toBe(nationality);
    }

    await page.getByRole("button", { name: "Clear all", exact: true }).click();
    await expect(page).not.toHaveURL(/nationality=/);
    await expect(page.locator(".selected-filters")).toHaveCount(0);
  });

  test("hobby facet filters results and the chip removes it", async ({ page }) => {
    await page.goto("/");
    await waitForCards(page);

    const hobbyGroup = sidebar(page).locator("fieldset", { has: page.getByText("Hobbies", { exact: true }) });
    const firstOption = hobbyGroup.locator(".facet-group__option").first();
    const hobby = await firstOption.locator(".facet-group__value").innerText();

    // Controlled by URL state, so it flips a render after the click: assert with retry instead of .check().
    const checkbox = firstOption.locator("input[type=checkbox]");
    await checkbox.click();
    await expect(checkbox).toBeChecked();
    await expect(page).toHaveURL(/[?&]hobby=/);
    await waitForCards(page);

    await page.getByRole("button", { name: `Remove ${hobby} filter` }).click();
    await expect(page).not.toHaveURL(/hobby=/);
  });

  test("sorting by age ascending then descending orders the cards", async ({ page }) => {
    await page.goto("/");
    await waitForCards(page);

    await page.getByLabel("Sort by").selectOption("age");
    await expect(page).toHaveURL(/[?&]sort=age/);
    await waitForCards(page);
    await expect
      .poll(async () => {
        const ages = (await page.locator(".user-card__age").allInnerTexts()).map(Number);
        return ages.length > 0 && ages.every((age, i) => i === 0 || ages[i - 1]! <= age);
      })
      .toBe(true);

    await page.getByRole("button", { name: /click to reverse/i }).click();
    await expect(page).toHaveURL(/[?&]order=desc/);
    await expect(page.getByRole("button", { name: /currently sorting descending/i })).toBeVisible();
    await expect
      .poll(async () => {
        const ages = (await page.locator(".user-card__age").allInnerTexts()).map(Number);
        return ages.length > 0 && ages.every((age, i) => i === 0 || ages[i - 1]! >= age);
      })
      .toBe(true);
  });

  test("filter state is restored from the URL", async ({ page }) => {
    await page.goto("/?sort=last_name&order=desc");
    await waitForCards(page);
    await expect(page.getByLabel("Sort by")).toHaveValue("last_name");
    await expect(page.getByRole("button", { name: /currently sorting descending/i })).toBeVisible();
  });

  test("infinite scroll loads more users", async ({ page }) => {
    await page.goto("/");
    await waitForCards(page);

    const responses: number[] = [];
    page.on("response", (res) => {
      const url = new URL(res.url());
      if (url.pathname === "/api/users") responses.push(Number(url.searchParams.get("page") ?? 1));
    });

    const feed = page.getByRole("feed", { name: "User results" });
    await expect
      .poll(
        async () => {
          await feed.evaluate((el) => el.scrollTo(0, el.scrollHeight));
          return responses.some((p) => p >= 2);
        },
        { timeout: 15_000 }
      )
      .toBe(true);
  });

  test("the +n hobby badge opens a popover with all hobbies", async ({ page }) => {
    await page.goto("/");
    await waitForCards(page);

    const badge = page.locator(".user-card__hobby-overflow").first();
    await expect(badge).toBeVisible();
    const total = Number((await badge.getAttribute("aria-label"))!.match(/\d+/)![0]);

    await badge.click();
    const popover = page.locator(".hobby-popover:popover-open");
    await expect(popover).toBeVisible();
    await expect(popover.locator("li")).toHaveCount(total);

    await page.keyboard.press("Escape");
    await expect(popover).toHaveCount(0);
  });
});
