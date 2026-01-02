import { Router } from "express";
import { ChartInkRouter } from "./chartInkRouter";
import { ZerodhaRouter } from "./zerodhaRouter";
import { twoFAToken } from "../utils/two_fa";

export const rootRouter = Router();

const routes = ["/chart-ink", "/zerodha"];

rootRouter.get("/", (_req, res) => {
  const host = _req.get("host");
  const protocol = _req.protocol;
  const fullUrls = routes.map((route) => `${protocol}://${host}${route}`);
  res.json({ status: "OK", routes: fullUrls });
});

rootRouter.use("/chart-ink", ChartInkRouter);
rootRouter.use("/zerodha", ZerodhaRouter);

rootRouter.use("/test", (_req, res) => {
  const twoFATokenValue = twoFAToken();
  res.status(200).send({ message: "Test route is working!", twoFATokenValue });
});
