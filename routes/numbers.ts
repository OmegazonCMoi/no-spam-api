import express from "express";
import asyncHandler from "express-async-handler";
import {
  getTopNumbers,
  getNumberUpdates,
  getNumberDetails,
} from "../controllers/numbersController";

const router = express.Router();

// Routes publiques (lecture seule) — /top et /updates avant /:number.
router.get("/top", asyncHandler(getTopNumbers as any));
router.get("/updates", asyncHandler(getNumberUpdates as any));
router.get("/:number", asyncHandler(getNumberDetails as any));

export default router;
