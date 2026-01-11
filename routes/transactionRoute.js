import express from "express";
import authMiddleware from "../middlewares/authMiddleware.js";
import { createTransaction, getTransactions } from '../controllers/transactionController.js'

const router = express.Router();

router.post("/", authMiddleware, createTransaction);
router.get("/", authMiddleware, getTransactions);

export default router;
