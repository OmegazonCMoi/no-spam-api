import express from "express";
import asyncHandler from "express-async-handler";
import { createReport } from "../controllers/reportsController";
import { reportRateLimit } from "../middlewares/security";

const router = express.Router();

router.post("/", reportRateLimit, asyncHandler(createReport as any));

export default router;
