import mongoose from "mongoose";
import Budget from "../models/Budget.js";
import Transaction from "../models/Transaction.js";

export const setBudget = async (req, res) => {
  try {
    const { category, amount, month } = req.body;

    const budget = await Budget.findOneAndUpdate(
      {
        userId: req.user.id,
        category,
        month,
      },
      { amount },
      { upsert: true, new: true },
    );

    res.json(budget);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const getBudgetStatus = async (req, res) => {
  try {
    const { month } = req.query;
    const budgets = await Budget.find({ userId: req.user.id, month });

    // 2. Convert string ID to ObjectId for the aggregation
    const userObjectId = new mongoose.Types.ObjectId(req.user.id);

    const results = await Promise.all(
      budgets.map(async (budget) => {
        // Simple date range
        const start = new Date(`${month}-01`);
        const end = new Date(new Date(start).setMonth(start.getMonth() + 1));

        const spent = await Transaction.aggregate([
          {
            $match: {
              userId: userObjectId, // 3. Use the converted ObjectId here
              category: budget.category,
              date: { $gte: start, $lt: end },
            },
          },
          {
            $group: {
              _id: null,
              total: { $sum: "$amount" },
            },
          },
        ]);

        const spentAmount = spent[0]?.total || 0;

        return {
          _id: budget._id,
          category: budget.category,
          limit: budget.amount,
          spent: spentAmount,
          remaining: budget.amount - spentAmount,
          exceeded: spentAmount > budget.amount,
        };
      }),
    );

    res.json(results);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const deleteBudget = async (req, res) => {
  try {
    const { id } = req.params;
    const budget = await Budget.findOneAndDelete({
      _id: id,
      userId: req.user.id, // Security check
    });

    if (!budget) {
      return res.status(404).json({ message: "Budget not found" });
    }

    res.json({ message: "Budget deleted successfully" });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};