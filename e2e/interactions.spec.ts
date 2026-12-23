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

test("Clear shows only when there is something to clear", async ({ page }) => {
  await page.goto("/");
  const box = page.getByLabel(/^Ask a question/);
  const clear = page.getByRole("button", { name: "Clear", exact: true });
  await expect(clear).toBeHidden();
  await box.fill("Microsoft");
  await expect(clear).toBeVisible();
  await box.fill("");
  await expect(clear).toBeHidden();
});

test("Clear removes a question, its answer, and the link note, using the keyboard", async ({
  page,
}) => {
  await page.goto("/");
  const box = page.getByLabel(/^Ask a question/);
  await box.fill("What did he build at Microsoft? https://example.com/job");
  await box.press("Enter");
  await expect(
    page.getByRole("heading", { name: /^Most relevant to/ }),
  ).toBeVisible();
  await expect(page.getByText(/^Looks like you pasted a link/)).toBeVisible();

  const clear = page.getByRole("button", { name: "Clear", exact: true });
  await clear.focus();
  await page.keyboard.press("Enter");

  await expect(box).toHaveValue("");
  await expect(box).toBeFocused();
  await expect(
    page.getByRole("heading", { name: /^Most relevant to/ }),
  ).toBeHidden();
  await expect(page.getByText(/^Looks like you pasted a link/)).toBeHidden();
  await expect(clear).toBeHidden();

  await page.keyboard.type("xylophone zeppelin");
  await page.keyboard.press("Enter");
  await expect(page.getByText(/^No strong match for/)).toBeVisible();
  await clear.click();
  await expect(page.getByText(/^No strong match for/)).toBeHidden();
  await expect(box).toBeFocused();
});

test("on a phone, the buttons sit below the box and Clear does not shrink it", async ({
  page,
  isMobile,
}) => {
  await page.goto("/");
  const box = page.getByLabel(/^Ask a question/);
  const ask = page.getByRole("button", { name: "Ask", exact: true });
  const clear = page.getByRole("button", { name: "Clear", exact: true });
  const widthBefore = (await box.boundingBox())!.width;

  await box.fill("Microsoft");
  await expect(clear).toBeVisible();
  // Measure all three at the same moment, because the page may still be scrolling.
  const [boxAfter, askBox, clearBox] = await box.evaluate(
    (element, buttons) =>
      [element, ...buttons].map((el) => {
        const { x, y, width, height } = el!.getBoundingClientRect();
        return { x, y, width, height };
      }),
    [await ask.elementHandle(), await clear.elementHandle()],
  );

  if (isMobile) {
    expect(boxAfter.width).toBe(widthBefore);
    expect(askBox.y).toBeGreaterThanOrEqual(boxAfter.y + boxAfter.height);
    expect(clearBox.y).toBeGreaterThanOrEqual(boxAfter.y + boxAfter.height);
  } else {
    // Larger screens keep the buttons beside the box.
    expect(askBox.x).toBeGreaterThanOrEqual(boxAfter.x + boxAfter.width);
    expect(clearBox.y).toBeLessThan(boxAfter.y + boxAfter.height);
  }
});

for (const colorScheme of ["light", "dark"] as const) {
  test(`Clear removes a job score and records nothing (${colorScheme} mode)`, async ({
    page,
  }) => {
    const job = `We are hiring a principal engineer to design and operate AI
      agents, retrieval pipelines, and LLM evaluation on AWS and Azure. You
      will build Python and TypeScript services, automate cloud infrastructure,
      lead architecture reviews, and mentor engineers across several teams.`;

    await page.addInitScript(() => {
      const events: unknown[] = [];
      Object.assign(window, {
        trackedEvents: events,
        umami: { track: (...args: unknown[]) => events.push(args) },
      });
    });
    await page.emulateMedia({ colorScheme });
    await page.goto("/");
    await page.getByLabel(/^Ask a question/).fill(job);
    await page.getByRole("button", { name: "Ask", exact: true }).click();
    await expect(page.getByText(/^\d+\.\d \/ 10$/)).toBeVisible();

    const trackedCount = () =>
      page.evaluate(
        () =>
          (window as unknown as { trackedEvents: unknown[] }).trackedEvents
            .length,
      );
    const before = await trackedCount();
    const sent: string[] = [];
    page.on("request", (request) => sent.push(request.url()));

    const clear = page.getByRole("button", { name: "Clear", exact: true });
    const overflow = () =>
      page.evaluate(
        () =>
          document.documentElement.scrollWidth -
          document.documentElement.clientWidth,
      );
    expect(
      await overflow(),
      "pixels wider than the screen",
    ).toBeLessThanOrEqual(0);
    await clear.click();

    const box = page.getByLabel(/^Ask a question/);
    await expect(box).toHaveValue("");
    await expect(box).toBeFocused();
    await expect(page.getByText(/^\d+\.\d \/ 10$/)).toBeHidden();
    await expect(clear).toBeHidden();
    expect(await trackedCount()).toBe(before);
    expect(sent).toEqual([]);
  });
}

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
