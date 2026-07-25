import { Router } from "express";
import healthRouter from "./health";
import businessesRouter from "./businesses";
import agentsRouter from "./agents";
import phoneNumbersRouter from "./phoneNumbers";
import callsRouter from "./calls";
import trainingRouter from "./training";

const router = Router();

router.use(healthRouter);
router.use(businessesRouter);
router.use(agentsRouter);
router.use(phoneNumbersRouter);
router.use(callsRouter);
router.use(trainingRouter);

export default router;
