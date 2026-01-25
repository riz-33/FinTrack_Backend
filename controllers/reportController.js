import mongoose from "mongoose";
import Transaction from "../models/Transaction.js";
import Account from "../models/Account.js";

export const getDashboardData = async (req, res) => {
    try {
        const { month } = req.query;

        const start = new Date(`${month}-01T00:00:00Z`); // "Z" means UTC
        const end = new Date(start);
        end.setMonth(end.getMonth() + 1);

        const transactions = await Transaction.find({
            userId: new mongoose.Types.ObjectId(req.user.id),
            date: { $gte: start, $lt: end }
        });

        let income = 0;
        let expense = 0;

        transactions.forEach(t => {
            if (t.type === "income") income += t.amount;
            if (t.type === "expense") expense += t.amount;
        });

        const accounts = await Account.find({ userId: req.user.id });
        const totalBalance = accounts.reduce(
            (sum, acc) => sum + acc.balance,
            0
        );

        res.json({
            income,
            expense,
            totalBalance,
            recentTransactions: transactions.sort((a, b) => new Date(b.date) - new Date(a.date)).slice(0, 5)
        });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};


export const expenseByCategory = async (req, res) => {
    try {
        const { month } = req.query;
        const start = new Date(`${month}-01T00:00:00Z`);
        const end = new Date(start);
        end.setMonth(end.getMonth() + 1);

        const data = await Transaction.aggregate([
            {
                $match: {
                    // 2. Convert string to ObjectId
                    userId: new mongoose.Types.ObjectId(req.user.id),
                    type: "expense",
                    date: { $gte: start, $lt: end }
                }
            },
            { $group: { _id: "$category", total: { $sum: "$amount" } } }
        ]);

        const formattedData = data.map(item => ({
            name: item._id || "Other",
            value: item.total
        }));

        res.json(formattedData);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

export const dailyExpenseTrend = async (req, res) => {
    try {
        const { month } = req.query;
        const start = new Date(`${month}-01T00:00:00Z`);
        const end = new Date(start);
        end.setMonth(end.getMonth() + 1);

        const trend = await Transaction.aggregate([
            {
                $match: {
                    // 2. Convert string to ObjectId
                    userId: new mongoose.Types.ObjectId(req.user.id),
                    type: "expense",
                    date: { $gte: start, $lt: end }
                }
            },
            { $group: { _id: { $dayOfMonth: "$date" }, total: { $sum: "$amount" } } },
            { $sort: { "_id": 1 } }
        ]);

        const formattedTrend = trend.map(item => ({
            day: item._id,
            amount: item.total
        }));

        res.json(formattedTrend);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

// reportsController.js
export const getNetWorthHistory = async (req, res) => {
    try {
        const userId = req.user.id;
        const monthsToTrack = 6;
        const history = [];

        // 1. Get current total balance as the starting point
        const accounts = await Account.find({ userId });
        let runningBalance = accounts.reduce((sum, acc) => sum + acc.balance, 0);

        // 2. Iterate backwards through months
        for (let i = 0; i < monthsToTrack; i++) {
            const date = new Date();
            date.setMonth(date.getMonth() - i);
            const monthLabel = date.toLocaleString('default', { month: 'short' });

            const startOfMonth = new Date(date.getFullYear(), date.getMonth(), 1);
            const endOfMonth = new Date(date.getFullYear(), date.getMonth() + 1, 0, 23, 59, 59);

            // We only adjust the balance for months *after* the current loop's month
            // to find what the balance WAS at the end of that specific month.
            if (i > 0) {
                const prevMonthEnd = new Date(date.getFullYear(), date.getMonth() + 1, 0, 23, 59, 59);
                const nextMonthStart = new Date(date.getFullYear(), date.getMonth() + 1, 1);

                // Find all transactions that happened AFTER this month but BEFORE "now"
                // and reverse their effect on the balance.
                const transactionsToReverse = await Transaction.find({
                    userId,
                    date: { $gt: prevMonthEnd }
                });

                runningBalance = accounts.reduce((sum, acc) => sum + acc.balance, 0);
                transactionsToReverse.forEach(tx => {
                    if (tx.type === 'income') runningBalance -= tx.amount;
                    if (tx.type === 'expense') runningBalance += tx.amount;
                });
            }

            history.unshift({
                month: monthLabel,
                balance: runningBalance,
            });
        }

        res.json(history);
    } catch (error) {
        res.status(500).json({ message: "Error calculating history" });
    }
};