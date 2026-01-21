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
      category,
      accountId,
      fromAccountId,
      toAccountId,
      categoryId,
      date,
      note,
    } = req.body;

    const numericAmount = Number(amount);
    if (isNaN(numericAmount) || numericAmount <= 0) {
      return res.status(400).json({ message: "Invalid amount provided" });
    }

    let transaction;

    // 🟢 INCOME
    if (type === "income") {
      const account = await Account.findById(accountId);
      if (!account)
        return res.status(404).json({ message: "Account not found" });

      account.balance += numericAmount;
      await account.save();

      transaction = await Transaction.create({
        userId: req.user.id,
        description,
        type,
        amount: numericAmount,
        category,
        accountId,
        categoryId,
        date,
        note,
      });
    }

    // 🔴 EXPENSE
    if (type === "expense") {
      const account = await Account.findById(accountId);
      if (!account)
        return res.status(404).json({ message: "Account not found" });

      // CHECK: Does account have enough?
      if (account.balance < numericAmount) {
        return res.status(400).json({
          message: `Insufficient funds in ${account.name}. Current balance: ${account.balance}`,
        });
      }

      account.balance -= numericAmount;
      await account.save();

      transaction = await Transaction.create({
        userId: req.user.id,
        description,
        type,
        amount: numericAmount,
        category,
        accountId,
        categoryId,
        date,
        note,
      });
    }

    // 🔄 TRANSFER (DOUBLE ENTRY)
    if (type === "transfer") {
      const fromAccount = await Account.findById(fromAccountId);
      const toAccount = await Account.findById(toAccountId);

      if (!fromAccount || !toAccount)
        return res.status(404).json({ message: "Account not found" });

      fromAccount.balance -= numericAmount;
      toAccount.balance += numericAmount;

      if (fromAccount.balance < numericAmount) {
        return res.status(400).json({
          message: `Insufficient funds in ${fromAccount.name} to complete transfer.`,
        });
      }

      await fromAccount.save();
      await toAccount.save();

      transaction = await Transaction.create({
        userId: req.user.id,
        description: description || "Transfer",
        category: category || "Transfer",
        amount: numericAmount,
        type,
        fromAccountId,
        toAccountId,
        date,
        note,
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
    let query = { userId: req.user.id };

    if (month) {
      const start = new Date(`${month}-01`);
      const end = new Date(start);
      end.setMonth(end.getMonth() + 1);
      query.date = { $gte: start, $lt: end };
    }

    const transactions = await Transaction.find(query)
      .populate("accountId", "name")
      .populate("categoryId", "name type")
      .populate("fromAccountId", "name")
      .populate("toAccountId", "name")
      .sort({ date: -1 });
    res.json(transactions);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const deleteTransaction = async (req, res) => {
  try {
    const { id } = req.params;
    const transaction = await Transaction.findById(id);

    if (!transaction)
      return res.status(404).json({ message: "Transaction not found" });

    // 1. REVERSE THE BALANCE CHANGE
    if (transaction.type === "income") {
      await Account.findByIdAndUpdate(transaction.accountId, {
        $inc: { balance: -transaction.amount },
      });
    } else if (transaction.type === "expense") {
      await Account.findByIdAndUpdate(transaction.accountId, {
        $inc: { balance: transaction.amount },
      });
    } else if (transaction.type === "transfer") {
      // Reverse transfer: Give money back to 'From', take from 'To'
      await Account.findByIdAndUpdate(transaction.fromAccountId, {
        $inc: { balance: transaction.amount },
      });
      await Account.findByIdAndUpdate(transaction.toAccountId, {
        $inc: { balance: -transaction.amount },
      });
    }

    // 2. DELETE THE TRANSACTION
    await Transaction.findByIdAndDelete(id);

    res.json({ message: "Transaction deleted successfully" });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const updateTransaction = async (req, res) => {
  try {
    const { id } = req.params;
    const oldTxn = await Transaction.findById(id);
    if (!oldTxn)
      return res.status(404).json({ message: "Transaction not found" });

    // 1. UNDO OLD TRANSACTION EFFECT
    if (oldTxn.type === "income") {
      await Account.findByIdAndUpdate(oldTxn.accountId, {
        $inc: { balance: -oldTxn.amount },
      });
    } else if (oldTxn.type === "expense") {
      await Account.findByIdAndUpdate(oldTxn.accountId, {
        $inc: { balance: oldTxn.amount },
      });
    } else if (oldTxn.type === "transfer") {
      await Account.findByIdAndUpdate(oldTxn.fromAccountId, {
        $inc: { balance: oldTxn.amount },
      });
      await Account.findByIdAndUpdate(oldTxn.toAccountId, {
        $inc: { balance: -oldTxn.amount },
      });
    }

    // 2. APPLY NEW DATA
    const updatedData = req.body;
    const newAmount = Number(updatedData.amount);

    if (updatedData.type === "income") {
      await Account.findByIdAndUpdate(updatedData.accountId, {
        $inc: { balance: newAmount },
      });
    } else if (updatedData.type === "expense") {
      await Account.findByIdAndUpdate(updatedData.accountId, {
        $inc: { balance: -newAmount },
      });
    } else if (updatedData.type === "transfer") {
      await Account.findByIdAndUpdate(updatedData.fromAccountId, {
        $inc: { balance: -newAmount },
      });
      await Account.findByIdAndUpdate(updatedData.toAccountId, {
        $inc: { balance: newAmount },
      });
    }

    // 3. SAVE UPDATED TRANSACTION
    const updatedTxn = await Transaction.findByIdAndUpdate(id, updatedData, {
      new: true,
    });
    res.json(updatedTxn);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};
