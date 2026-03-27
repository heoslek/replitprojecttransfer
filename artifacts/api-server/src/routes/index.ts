import { Router, type IRouter } from "express";
import healthRouter from "./health";
import hellcaseRouter from "./hellcase";
import chatRouter from "./chat";

const router: IRouter = Router();

router.use(healthRouter);
router.use(hellcaseRouter);
router.use(chatRouter);

export default router;
