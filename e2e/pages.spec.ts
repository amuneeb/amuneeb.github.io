import { site } from "../src/config/site";
import { expect, PAGES, test } from "./fixtures";

for (const path of PAGES) {
  test(`${path} has the correct social preview tags`, async ({ page }) => {
    await page.goto(path);
    const title = path === "/" ? site.title : await page.title();
    const description =
      path === "/"
        ? site.ogDescription
        : await page
            .locator('meta[name="description"]')
            .getAttribute("content");
    if (!description) throw new Error(`Missing description for ${path}`);
    const image = `${site.url}${site.ogImage.path}`;
    const tags = {
      "og:title": title,
      "og:description": description,
      "og:url": `${site.url}${path}`,
      "og:type": "website",
      "og:image": image,
      "og:image:width": String(site.ogImage.width),
      "og:image:height": String(site.ogImage.height),
      "og:image:alt": site.ogImage.alt,
      "twitter:card": "summary_large_image",
      "twitter:title": title,
      "twitter:description": description,
      "twitter:image": image,
    };
    for (const [tag, content] of Object.entries(tags)) {
      const attribute = tag.startsWith("og:") ? "property" : "name";
      await expect(
        page.locator(`head meta[${attribute}="${tag}"]`),
      ).toHaveAttribute("content", content);
    }
  });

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

test("the unused starter images are no longer published", async ({
  request,
}) => {
  for (const name of ["file", "globe", "next", "vercel", "window"]) {
    const response = await request.get(`/${name}.svg`);
    expect(response.status(), `/${name}.svg`).toBe(404);
  }
});

for (const colorScheme of ["light", "dark"] as const) {
  test(`an unknown address shows the not-found page (${colorScheme} mode)`, async ({
    page,
    request,
  }) => {
    const errors: string[] = [];
    page.on("pageerror", (error) => errors.push(error.message));
    page.on("console", (message) => {
      // The browser logs the 404 response itself as an error; ignore only that.
      if (message.type() === "error" && !/status of 404/.test(message.text())) {
        errors.push(message.text());
      }
    });
    await page.emulateMedia({ colorScheme });

    const response = await page.goto("/no-such-page/");
    expect(response?.status()).toBe(404);
    await expect(
      page.getByRole("heading", { level: 1, name: "Page not found" }),
    ).toBeVisible();

    const main = page.getByRole("main");
    const links = {
      "Go to the home page": "/",
      "AI inventory & operations platform": "/ai-operations-platform/",
      "Career Vault": "/career-vault/",
      "Falah Academy — Website & Family Operations Platform":
        "/falah-platform/",
    };
    for (const [name, path] of Object.entries(links)) {
      const link = main.getByRole("link", { name, exact: true });
      await expect(link).toBeVisible();
      const href = await link.evaluate((a) => (a as HTMLAnchorElement).href);
      expect(new URL(href).pathname).toBe(path);
      expect((await request.get(path)).status()).toBe(200);
    }

    const background = await page.evaluate(
      () => getComputedStyle(document.body).backgroundColor,
    );
    const isDark = background === "rgb(10, 10, 10)";
    expect(isDark, `body background ${background}`).toBe(
      colorScheme === "dark",
    );

    const overflow = await page.evaluate(
      () =>
        document.documentElement.scrollWidth -
        document.documentElement.clientWidth,
    );
    expect(overflow, "pixels wider than the screen").toBeLessThanOrEqual(0);

    expect(errors).toEqual([]);
  });
}

const CASE_STUDIES = {
  "/ai-operations-platform/": "/#enterprise-heading",
  "/career-vault/": "/#projects",
  "/falah-platform/": "/#projects",
};

for (const [path, backHref] of Object.entries(CASE_STUDIES)) {
  for (const colorScheme of ["light", "dark"] as const) {
    test(`${path} ends with working Back and Get in touch links (${colorScheme} mode)`, async ({
      page,
    }) => {
      await page.emulateMedia({ colorScheme });
      await page.goto(path);

      const footer = page.locator("main > footer");
      const back = footer.getByRole("link", { name: "Back to all projects" });
      const contact = footer.getByRole("link", {
        name: "Get in touch",
        exact: true,
      });
      await expect(back).toBeVisible();
      await expect(back).toHaveAttribute("href", backHref);
      await expect(contact).toBeVisible();
      await expect(contact).toHaveAttribute("href", "/#contact-heading");

      // Styled like the site's other text links, in both color schemes.
      const style = (link: typeof back) =>
        link.evaluate((a) => {
          const { color, fontSize, fontWeight } = getComputedStyle(a);
          return { color, fontSize, fontWeight };
        });
      expect(await style(contact)).toEqual(await style(back));
      const background = await page.evaluate(
        () => getComputedStyle(document.body).backgroundColor,
      );
      expect(background === "rgb(10, 10, 10)", `body ${background}`).toBe(
        colorScheme === "dark",
      );

      const overflow = await page.evaluate(
        () =>
          document.documentElement.scrollWidth -
          document.documentElement.clientWidth,
      );
      expect(overflow, "pixels wider than the screen").toBeLessThanOrEqual(0);

      // Works with the keyboard: Tab from Back reaches it, Enter opens contact.
      await back.focus();
      await page.keyboard.press("Tab");
      await expect(contact).toBeFocused();
      await page.keyboard.press("Enter");
      await expect(page).toHaveURL(/\/#contact-heading$/);
      await expect(
        page.getByRole("heading", { name: "Get in touch" }),
      ).toBeInViewport();

      // Back to all projects still opens the projects on the home page.
      await page.goto(path);
      await back.click();
      await expect(page).toHaveURL(new RegExp(`${backHref}$`));
      await expect(page.locator(backHref.slice(1))).toBeInViewport();
    });

    test(`${path} ends with a working Back to top link (${colorScheme} mode)`, async ({
      page,
    }) => {
      await page.emulateMedia({ colorScheme });
      await page.goto(path);

      const footer = page.locator("main > footer");
      const contact = footer.getByRole("link", {
        name: "Get in touch",
        exact: true,
      });
      const top = footer.getByRole("link", { name: "Back to top" });
      await expect(top).toBeVisible();
      await expect(top).toHaveAttribute("href", "#main");

      // Styled like the other two footer links, in both color schemes.
      const style = (link: typeof top) =>
        link.evaluate((a) => {
          const { color, fontSize, fontWeight } = getComputedStyle(a);
          return { color, fontSize, fontWeight };
        });
      expect(await style(top)).toEqual(await style(contact));
      const background = await page.evaluate(
        () => getComputedStyle(document.body).backgroundColor,
      );
      expect(background === "rgb(10, 10, 10)", `body ${background}`).toBe(
        colorScheme === "dark",
      );

      const overflow = await page.evaluate(
        () =>
          document.documentElement.scrollWidth -
          document.documentElement.clientWidth,
      );
      expect(overflow, "pixels wider than the screen").toBeLessThanOrEqual(0);

      // Works with the keyboard: Tab from Get in touch reaches it, and Enter
      // returns to the top of the same page with focus moved there. Enter is
      // pressed at once, while the page may still be scrolling down to the
      // link, and several times, because that only fails some of the time.
      for (let attempt = 1; attempt <= 6; attempt++) {
        await page.goto(path);
        await contact.focus();
        await page.keyboard.press("Tab");
        await expect(top).toBeFocused();
        await page.keyboard.press("Enter");
        await expect(page).toHaveURL(new RegExp(`${path}#main$`));
        await expect(page.getByRole("main")).toBeFocused();
        await expect
          .poll(() => page.evaluate(() => window.scrollY), {
            message: `back at the top on attempt ${attempt}`,
          })
          .toBe(0);
        await expect(page.getByRole("heading", { level: 1 })).toBeInViewport();
      }

      // The next Tab continues from the top of the page.
      await page.keyboard.press("Tab");
      await expect(
        page.getByRole("navigation", { name: "Breadcrumb" }).getByRole("link"),
      ).toBeFocused();

      // A mouse click still scrolls smoothly to the top and moves focus there.
      await page.goto(path);
      await top.click();
      const scrollBehavior = await page.evaluate(
        () => getComputedStyle(document.documentElement).scrollBehavior,
      );
      expect(scrollBehavior).toBe("smooth");
      await expect(page).toHaveURL(new RegExp(`${path}#main$`));
      await expect(page.getByRole("main")).toBeFocused();
      await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(0);
    });
  }
}

for (const colorScheme of ["light", "dark"] as const) {
  test(`the home page ends with a working Back to top link (${colorScheme} mode)`, async ({
    page,
  }) => {
    await page.emulateMedia({ colorScheme });
    await page.goto("/");

    const footer = page.locator("body > footer");
    const linkedin = footer.getByRole("link", { name: /LinkedIn/ });
    const top = footer.getByRole("link", { name: "Back to top" });
    await expect(top).toBeVisible();
    await expect(top).toHaveAttribute("href", "#main");

    // It is the last link on the page.
    await expect(page.getByRole("link").last()).toHaveText("↑ Back to top");

    // Styled like the other footer links, in both color schemes.
    const style = (link: typeof top) =>
      link.evaluate((a) => {
        const { color, fontSize, fontWeight } = getComputedStyle(a);
        return { color, fontSize, fontWeight };
      });
    const homeStyle = await style(top);
    expect(homeStyle).toEqual(await style(linkedin));
    const background = await page.evaluate(
      () => getComputedStyle(document.body).backgroundColor,
    );
    expect(background === "rgb(10, 10, 10)", `body ${background}`).toBe(
      colorScheme === "dark",
    );

    const overflow = await page.evaluate(
      () =>
        document.documentElement.scrollWidth -
        document.documentElement.clientWidth,
    );
    expect(overflow, "pixels wider than the screen").toBeLessThanOrEqual(0);

    // Works with the keyboard: Tab from LinkedIn reaches it, and Enter returns
    // to the top of the page with focus moved there. Enter is pressed at once,
    // while the page may still be scrolling down to the link, and several
    // times, because that only fails some of the time.
    for (let attempt = 1; attempt <= 6; attempt++) {
      await page.goto("/");
      await linkedin.focus();
      await page.keyboard.press("Tab");
      await expect(top).toBeFocused();
      await page.keyboard.press("Enter");
      await expect(page).toHaveURL(/\/#main$/);
      await expect(page.getByRole("main")).toBeFocused();
      await expect
        .poll(() => page.evaluate(() => window.scrollY), {
          message: `back at the top on attempt ${attempt}`,
        })
        .toBe(0);
      await expect(page.getByRole("heading", { level: 1 })).toBeInViewport();
    }

    // The next Tab continues from the top of the page.
    await page.keyboard.press("Tab");
    await expect(
      page.getByRole("link", { name: "View projects", exact: true }),
    ).toBeFocused();

    // A mouse click still scrolls smoothly to the top and moves focus there.
    await page.goto("/");
    await top.click();
    const scrollBehavior = await page.evaluate(
      () => getComputedStyle(document.documentElement).scrollBehavior,
    );
    expect(scrollBehavior).toBe("smooth");
    await expect(page).toHaveURL(/\/#main$/);
    await expect(page.getByRole("main")).toBeFocused();
    await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(0);

    // Looks the same as the Back to top link on a case study.
    await page.goto("/career-vault/");
    const caseStudyTop = page
      .locator("main > footer")
      .getByRole("link", { name: "Back to top" });
    expect(await style(caseStudyTop)).toEqual(homeStyle);
  });
}
