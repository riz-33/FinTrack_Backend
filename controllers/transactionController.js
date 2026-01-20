import Transaction from "../models/Transaction.js";
import Account from "../models/Account.js";

/**
 * CREATE TRANSACTION
 */
export const createTransaction = async (req, res) => {
  try {
    const {
      description,
      type,
      amount,
      accountId,
      fromAccountId,
      toAccountId,
      categoryId,
      date,
      note
    } = req.body;

    if (amount <= 0)
      return res.status(400).json({ message: "Invalid amount" });

    let transaction;

    // 🟢 INCOME
    if (type === "income") {
      const account = await Account.findById(accountId);
      if (!account)
        return res.status(404).json({ message: "Account not found" });

      account.balance += amount;
      await account.save();

      transaction = await Transaction.create({
        userId: req.user.id,
        description,
        type,
        amount,
        accountId,
        categoryId,
        date,
        note
      });
    }

    // 🔴 EXPENSE
    if (type === "expense") {
      const account = await Account.findById(accountId);
      if (!account)
        return res.status(404).json({ message: "Account not found" });

      account.balance -= amount;
      await account.save();

      transaction = await Transaction.create({
        userId: req.user.id,
        description,
        type,
        amount,
        accountId,
        categoryId,
        date,
        note
      });
    }

    // 🔄 TRANSFER (DOUBLE ENTRY)
    if (type === "transfer") {
      const fromAccount = await Account.findById(fromAccountId);
      const toAccount = await Account.findById(toAccountId);

      if (!fromAccount || !toAccount)
        return res.status(404).json({ message: "Account not found" });

      fromAccount.balance -= amount;
      toAccount.balance += amount;

      await fromAccount.save();
      await toAccount.save();

      transaction = await Transaction.create({
        userId: req.user.id,
        transaction,
        type,
        amount,
        fromAccountId,
        toAccountId,
        date,
        note
      });
    }

    res.status(201).json(transaction);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const getTransactions = async (req, res) => {
  try {
    const { month } = req.query; // format: YYYY-MM
    const start = new Date(`${month}-01`);
    const end = new Date(start);
    end.setMonth(end.getMonth() + 1);

    const transactions = await Transaction.find({
      userId: req.user.id,
      date: { $gte: start, $lt: end }
    })
      .populate("accountId", "name")
      .populate("categoryId", "name type")
      .sort({ date: -1 });

    res.json(transactions);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

