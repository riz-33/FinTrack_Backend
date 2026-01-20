import mongoose from "mongoose";

const transactionSchema = new mongoose.Schema(
    {
        userId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true
        },
        description: {
            type: String,
            required: true
        },
        type: {
            type: String,
            enum: ["income", "expense", "transfer"],
            required: true
        },

        amount: {
            type: Number,
            required: true
        },

        accountId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Account"
        },

        fromAccountId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Account"
        },

        toAccountId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Account"
        },

        categoryId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Category"
        },

        date: {
            type: Date,
            default: Date.now
        },

        note: String
    },
    { timestamps: true }
);

export default mongoose.model("Transaction", transactionSchema);
