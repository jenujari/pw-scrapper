import { Router } from "express";
import { Browser, BrowserContext, chromium, Page } from "playwright";
import csvtojsonV2 from "csvtojson/v2";

export const ChartInkRouter = Router();

const routes = ["/get-screener-data"];

ChartInkRouter.get("/", (_req, res) => {
  const host = _req.get("host");
  const protocol = _req.protocol;
  const fullUrls = routes.map(
    (route) => `${protocol}://${host}/chart-ink${route}`
  );
  res.json({ status: "OK", routes: fullUrls });
});

ChartInkRouter.get("/get-screener-data", async (req, res) => {
  const baseurl = process.env.CHART_INK_BASE_URL || "";

  if (!baseurl) {
    res.status(500).json({
      status: "ERROR",
      message: "CHART_INK_BASE_URL URL not set in environment variables",
    });
    return;
  }

  const screenerPath = req.query.screenerPath as string;

  if (!screenerPath) {
    res.status(500).json({
      status: "ERROR",
      message: "screenerPath query parameter not set in request url",
    });
    return;
  }

  const url = `${baseurl}${screenerPath}`;

  let browser: Browser | undefined = undefined;
  let page: Page | undefined = undefined;
  let context: BrowserContext | undefined = undefined;

  try {
    // increase/disable launch timeout and run headless to avoid UI hang on Windows
    browser = await chromium.launch({
      headless: true,
      timeout: 0, // 0 = no timeout; or set to a large ms value e.g. 120_000
      args: ["--disable-dev-shm-usage", "--no-sandbox"],
    });

    context = await browser.newContext();
    // grant permissions for the specific origin
    await context.grantPermissions(["clipboard-read", "clipboard-write"], {
      origin: url,
    });

    page = await context.newPage();
    // console.log("Browser launched and page created.");
    await page.goto(url, { timeout: 60000 });

    await page.getByRole("table").getByText("Volume").waitFor();
    await page.getByRole("table").getByText("Volume").click();
    await page.getByRole("table").getByText("Volume").click();
    await page
      .locator("div")
      .filter({ hasText: /^Copy$/ })
      .first()
      .click();
    await page.getByText("table").click();
    await page.getByRole("dialog").getByText("Ok", { exact: true }).click();

    // console.log("data copied to clipboard.");
    const clipboardText = await page.evaluate(() => {
      return (navigator as any).clipboard.readText();
    });

    // console.log("Clipboard text retrieved.");
    const jsonObj = await csvtojsonV2({ delimiter: "\t" }).fromString(
      clipboardText
    );

    // console.log("CSV converted to JSON.");
    await page.close();
    await context.close();
    await browser.close();
    res.json({ status: "OK", data: jsonObj });
  } catch (err) {
    console.error("Error in scraping route:", err);
    if (page) {
      try {
        await page.close();
      } catch (_) {}
    }
    if (context) {
      try {
        await context.close();
      } catch (_) {}
    }
    if (browser) {
      try {
        await browser.close();
      } catch (_) {}
    }
    res.status(500).json({ status: "ERROR", message: String(err) });
  }
});
