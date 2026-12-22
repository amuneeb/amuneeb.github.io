import { expect, PAGES, test } from "./fixtures";

for (const path of PAGES) {
  test(`${path} loads without errors, broken images, or sideways scrolling`, async ({
    page,
  }) => {
    const errors: string[] = [];
    page.on("pageerror", (error) => errors.push(error.message));
    page.on("console", (message) => {
      if (message.type() === "error") errors.push(message.text());
    });

    const response = await page.goto(path);
    expect(response?.status()).toBe(200);
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();

    const brokenImages = await page.evaluate(async () => {
      const images = [...document.images];
      images.forEach((image) => (image.loading = "eager"));
      const results = await Promise.all(
        images.map((image) =>
          image.decode().then(
            () => null,
            () => image.src,
          ),
        ),
      );
      return results.filter(Boolean);
    });
    expect(brokenImages).toEqual([]);

    const overflow = await page.evaluate(
      () =>
        document.documentElement.scrollWidth -
        document.documentElement.clientWidth,
    );
    expect(overflow, "pixels wider than the screen").toBeLessThanOrEqual(0);

    expect(errors).toEqual([]);
  });
}

test("the sitemap lists exactly the tested pages", async ({ request }) => {
  const xml = await (await request.get("/sitemap.xml")).text();
  const paths = [...xml.matchAll(/<loc>(.*?)<\/loc>/g)].map(
    ([, url]) => new URL(url).pathname,
  );
  expect(paths.sort()).toEqual([...PAGES].sort());
});

test("every internal link leads somewhere", async ({ page, request }) => {
  const links = new Set<string>();
  for (const path of PAGES) {
    await page.goto(path);
    const found = await page
      .locator("a[href]")
      .evaluateAll((anchors) =>
        anchors
          .map((anchor) => (anchor as HTMLAnchorElement).href)
          .filter((href) => new URL(href).origin === location.origin),
      );
    found.forEach((href) => links.add(href));
  }
  expect(links.size).toBeGreaterThan(0);

  const broken: string[] = [];
  for (const href of links) {
    const { pathname, hash } = new URL(href);
    const response = await request.get(pathname);
    if (!response.ok()) {
      broken.push(`${href} returned ${response.status()}`);
    } else if (hash) {
      const id = decodeURIComponent(hash.slice(1));
      if (!(await response.text()).includes(`id="${id}"`)) {
        broken.push(`${href} has no matching section`);
      }
    }
  }
  expect(broken).toEqual([]);
});

test("the resume is a real PDF", async ({ request }) => {
  const response = await request.get("/Muneeb-Abbasi-Resume.pdf");
  expect(response.status()).toBe(200);
  expect((await response.body()).subarray(0, 5).toString()).toBe("%PDF-");
});

test("an unknown address shows the not-found page", async ({ page }) => {
  const response = await page.goto("/no-such-page/");
  expect(response?.status()).toBe(404);
  await expect(page.getByText("This page could not be found.")).toBeVisible();
});
