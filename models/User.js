import mongoose from "mongoose";

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true
    },
    email: {
      type: String,
      required: true,
      unique: true
    },
    password: {
      type: String,
      required: true
    },
    baseCurrency: {
      type: String,
      default: "USD"
    },
    plan: {
      type: String,
      default: "free"
    },
    avatar: {
      type: String,
      default: "",
    },

  },
  { timestamps: true }
);

export default mongoose.model("User", userSchema);
