import { request } from "express";
import Account from "../models/Account.js";

export const createAccount = async (req, res) => {
    try {
        const { name, type, balance, currency } = req.body;

        const account = await Account.create({
            userId: req.user.id,
            name,
            type,
            balance,
            currency: req.user.baseCurrency || currency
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

export const editAccount = async (req, res) => {
    try {
        const { id } = req.params;
        const { name, type, balance, currency } = req.body;
        const account = await Account.findOneAndUpdate(
            { _id: id, userId: req.user.id },
            { name, type, balance, currency },
            { new: true }
        );
        if (!account) {
            return res.status(404).json({ message: "Account not found" });
        }
        res.json(account);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

export const deleteAccount = async (req, res) => {
    try {
        const { id } = req.params;
        const account = await Account.findOneAndDelete({ _id: id, userId: req.user.id });
        if (!account) {
            return res.status(404).json({ message: "Account not found" });
        }
        res.json({ message: "Account deleted successfully" });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};
