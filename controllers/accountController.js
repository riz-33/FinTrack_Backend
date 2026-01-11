import Account from "../models/Account.js";

export const createAccount = async (req, res) => {
    try {
        const { name, type, openingBalance = 0, currency } = req.body;

        const account = await Account.create({
            userId: req.user.id,
            name,
            type,
            balance: openingBalance,
            currency
        });

        res.status(201).json(account);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

export const getAccounts = async (req, res) => {
    try {
        const accounts = await Account.find({ userId: req.user.id });
        res.json(accounts);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};
