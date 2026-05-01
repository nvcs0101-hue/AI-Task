import { Router, type IRouter } from "express";
import healthRouter from "./health.js";
import solarRouter from "./solar/index.js";

const router: IRouter = Router();

router.use(healthRouter);
router.use("/solar", solarRouter);

export default router;
