import { expect, test } from "./fixtures";

test("an example question shows matching experience", async ({ page }) => {
  await page.goto("/");
  await page
    .getByRole("button", { name: "What did he build at Microsoft?" })
    .click();
  await expect(
    page.getByRole("heading", { name: /^Most relevant to/ }),
  ).toBeVisible();
  await expect(page.getByRole("link", { name: /Microsoft \(/ })).toBeVisible();
});

test("a question with no match offers the resume and contact links", async ({
  page,
}) => {
  await page.goto("/");
  await page.getByLabel(/^Ask a question/).fill("xylophone zeppelin");
  await page.getByRole("button", { name: "Ask", exact: true }).click();
  await expect(page.getByText(/^No strong match for/)).toBeVisible();
  await expect(
    page.getByRole("link", { name: "download the resume" }),
  ).toBeVisible();
});

test("a pasted job description is scored and never leaves the page", async ({
  page,
}) => {
  const secret = "zyxwvcorp";
  const job = `${secret} is hiring a principal engineer to design and operate
    AI agents, retrieval pipelines, and LLM evaluation on AWS and Azure. You
    will build Python and TypeScript services, automate cloud infrastructure,
    lead architecture reviews, and mentor engineers across several teams.`;

  await page.addInitScript(() => {
    const events: unknown[] = [];
    Object.assign(window, {
      trackedEvents: events,
      umami: { track: (...args: unknown[]) => events.push(args) },
    });
  });
  const sent: string[] = [];
  page.on("request", (request) =>
    sent.push(`${request.url()} ${request.postData() ?? ""}`),
  );

  await page.goto("/");
  await page.getByLabel(/^Ask a question/).fill(job);
  await page.getByRole("button", { name: "Ask", exact: true }).click();
  await expect(page.getByText(/^\d+\.\d \/ 10$/)).toBeVisible();

  const tracked = await page.evaluate(() =>
    JSON.stringify(
      (window as unknown as { trackedEvents: unknown }).trackedEvents,
    ),
  );
  expect(tracked).toContain("fit-check");
  expect(tracked.toLowerCase()).not.toContain(secret);
  expect(sent.join("\n").toLowerCase()).not.toContain(secret);
});

test("a screenshot opens full size and closes again", async ({ page }) => {
  await page.goto("/career-vault/");
  await page
    .getByRole("button", { name: /^View full size/ })
    .first()
    .click();
  const dialog = page.getByRole("dialog");
  await expect(dialog).toBeVisible();
  await dialog.getByRole("button", { name: "Close full-size view" }).click();
  await expect(dialog).toBeHidden();
});

test("arrow keys move between architecture layers", async ({ page }) => {
  await page.goto("/ai-operations-platform/");
  const tabs = page
    .getByRole("tablist", { name: "Architecture layers" })
    .getByRole("tab");
  await tabs.first().click();
  await page.keyboard.press("ArrowRight");
  await expect(tabs.nth(1)).toBeFocused();
  await expect(tabs.nth(1)).toHaveAttribute("aria-selected", "true");
  await expect(page.getByRole("tabpanel")).toHaveAttribute(
    "aria-labelledby",
    (await tabs.nth(1).getAttribute("id")) ?? "",
  );
});
