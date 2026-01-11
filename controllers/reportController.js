import Transaction from "../models/Transaction.js";
import Account from "../models/Account.js";

export const getDashboardData = async (req, res) => {
    try {
        const { month } = req.query;

        const start = new Date(`${month}-01`);
        const end = new Date(start);
        end.setMonth(end.getMonth() + 1);

        const transactions = await Transaction.find({
            userId: req.user.id,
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
            totalBalance
        });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

export const expenseByCategory = async (req, res) => {
    try {
        const { month } = req.query;
        const start = new Date(`${month}-01`);
        const end = new Date(start);
        end.setMonth(end.getMonth() + 1);

        const data = await Transaction.aggregate([
            {
                $match: {
                    userId: req.user.id,
                    type: "expense",
                    date: { $gte: start, $lt: end }
                }
            },
            {
                $group: {
                    _id: "$categoryId",
                    total: { $sum: "$amount" }
                }
            }
        ]);

        res.json(data);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

export const dailyExpenseTrend = async (req, res) => {
    try {
        const { month } = req.query;

        const start = new Date(`${month}-01`);
        const end = new Date(start);
        end.setMonth(end.getMonth() + 1);

        const trend = await Transaction.aggregate([
            {
                $match: {
                    userId: req.user.id,
                    type: "expense",
                    date: { $gte: start, $lt: end }
                }
            },
            {
                $group: {
                    _id: { $dayOfMonth: "$date" },
                    total: { $sum: "$amount" }
                }
            },
            { $sort: { "_id": 1 } }
        ]);

        res.json(trend);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};
