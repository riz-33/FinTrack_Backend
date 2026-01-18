import mongoose from "mongoose";

const accountSchema = new mongoose.Schema(
    {
        userId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true
        },
        name: {
            type: String,
            required: true
        },
        type: {
            type: String,
            enum: ["cash", "bank", "credit", "savings"],
            required: true
        },
        balance: {
            type: Number,
            default: 0
        },
        currency: {
            type: String,
            default: "USD"
        }
    },
    { timestamps: true }
);

export default mongoose.model("Account", accountSchema);
