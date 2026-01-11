import express from "express";
import authMiddleware from "../middlewares/authMiddleware.js";
import {
    getDashboardData,
    expenseByCategory,
    dailyExpenseTrend
} from "../controllers/reportController.js";

const router = express.Router();

router.get("/dashboard", authMiddleware, getDashboardData);
router.get("/expense-category", authMiddleware, expenseByCategory);
router.get("/daily-trend", authMiddleware, dailyExpenseTrend);

export default router;