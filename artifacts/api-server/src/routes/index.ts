import { Router, type IRouter } from "express";
import healthRouter from "./health";
import hellcaseRouter from "./hellcase";

const router: IRouter = Router();

router.use(healthRouter);
router.use(hellcaseRouter);

export default router;
