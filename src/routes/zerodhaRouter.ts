import { Router } from "express";
import { twoFAToken } from "./../utils/two_fa";
import { Browser, BrowserContext, chromium, Page } from "playwright";

let RequestTokenResolver: ((arg0: string) => void) | null = null;
let RequestTokenValue = null;

export const ZerodhaRouter = Router();

const routes = ["/get-request-token", "/auth-complete"];

ZerodhaRouter.get("/", (_req, res) => {
  const host = _req.get("host");
  const protocol = _req.protocol;
  const fullUrls = routes.map(
    (route) => `${protocol}://${host}/chart-ink${route}`
  );
  res.json({ status: "OK", routes: fullUrls });
});

ZerodhaRouter.post("/get-request-token", async (req, res) => {
  const loginUrl = req.body.loginUrl as string;
  const username = req.body.username as string;
  const password = req.body.password as string;
  const twoFA = twoFAToken();

  let browser: Browser | undefined = undefined;
  let page: Page | undefined = undefined;
  let context: BrowserContext | undefined = undefined;

  // If already waiting, prevent multiple waiters
  if (RequestTokenResolver) {
    return res
      .status(400)
      .json({ error: "Already waiting for a request token" });
  }

  if (!loginUrl || !username || !password) {
    return res.status(400).json({
      error: "Missing required parameters: loginUrl, username, or password",
    });
  }

  try {
    // increase/disable launch timeout and run headless to avoid UI hang on Windows
    browser = await chromium.launch({
      headless: true,
      timeout: 0, // 0 = no timeout; or set to a large ms value e.g. 120_000
      args: ["--disable-dev-shm-usage", "--no-sandbox"],
    });

    context = await browser.newContext();
    page = await context.newPage();
    await page.goto(loginUrl, { timeout: 60000 });
    await page.waitForSelector("input#userid");
    await page
      .getByRole("textbox", { name: "Phone number or User ID" })
      .fill(username);
    await page.getByRole("textbox", { name: "Password" }).fill(password);
    await page.getByRole("button", { name: "Login" }).click();
    await page.getByRole("spinbutton", { name: "External TOTP" }).fill(twoFA);

    const token = await new Promise((resolve) => {
      RequestTokenResolver = resolve;
    });

    // console.log("Received request token in main api :", token);

    await context.close();
    await browser.close();

    // console.log("Browser closed after getting request token.");

    res.status(200).json({ status: "OK", data: { token } });
  } catch (err) {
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

  return;
});

ZerodhaRouter.get("/auth-complete", async (req, res) => {
  const host = req.get("host");
  const protocol = req.protocol;
  const request_token = req.query.request_token as string;
  const redirectURL = `${protocol}://${host}/`;

  console.log("Received request_token:", request_token);

  if (!request_token) {
    res.status(400).send("Missing request_token parameter");
    console.error(
      `Missing request_token parameter, got ${JSON.stringify(req.query)}`
    );
    return;
  }

  RequestTokenValue = request_token;

  if (RequestTokenResolver) {
    RequestTokenResolver(RequestTokenValue);
    RequestTokenResolver = null;
    RequestTokenValue = null;
  }

  res
    .status(200)
    .set("Refresh", `2; url=${redirectURL}`)
    .send("Redirecting in 2 seconds…");

  return;
});
