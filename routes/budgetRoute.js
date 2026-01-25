import express from "express";
import authMiddleware from "../middlewares/authMiddleware.js";
import {
    setBudget,
    getBudgetStatus,
    deleteBudget
} from "../controllers/budgetController.js";

const router = express.Router();

router.post("/", authMiddleware, setBudget);
router.get("/", authMiddleware, getBudgetStatus);
router.delete("/:id", authMiddleware, deleteBudget);


export default router;
