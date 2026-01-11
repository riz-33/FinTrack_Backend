import Budget from "../models/Budget.js";
import Transaction from "../models/Transaction.js";

export const setBudget = async (req, res) => {
  try {
    const { categoryId, amount, month } = req.body;

    const budget = await Budget.findOneAndUpdate(
      {
        userId: req.user.id,
        categoryId,
        month
      },
      { amount },
      { upsert: true, new: true }
    );

    res.json(budget);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const getBudgetStatus = async (req, res) => {
  try {
    const { month } = req.query;

    const budgets = await Budget.find({
      userId: req.user.id,
      month
    }).populate("categoryId", "name");

    const results = [];

    for (let budget of budgets) {
      const spent = await Transaction.aggregate([
        {
          $match: {
            userId: req.user.id,
            categoryId: budget.categoryId._id,
            type: "expense",
            date: {
              $gte: new Date(`${month}-01`),
              $lt: new Date(new Date(`${month}-01`).setMonth(new Date(`${month}-01`).getMonth() + 1))
            }
          }
        },
        {
          $group: {
            _id: null,
            total: { $sum: "$amount" }
          }
        }
      ]);

      const spentAmount = spent[0]?.total || 0;

      results.push({
        category: budget.categoryId.name,
        budget: budget.amount,
        spent: spentAmount,
        remaining: budget.amount - spentAmount,
        exceeded: spentAmount > budget.amount
      });
    }

    res.json(results);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};
