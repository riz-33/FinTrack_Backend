import express from "express";
import authMiddleware from "../middlewares/authMiddleware.js";
import {
    setBudget,
    getBudgetStatus
} from "../controllers/budgetController.js";

const router = express.Router();

router.post("/", authMiddleware, setBudget);
router.get("/", authMiddleware, getBudgetStatus);

export default router;
