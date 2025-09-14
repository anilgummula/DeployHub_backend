// models/User.js
import mongoose from "mongoose";

const userSchema = new mongoose.Schema(
  {
    githubId: {
      type: String,
      required: true,
      unique: true,
    },
    name: {
      type: String,
    },
    username: {
      type: String,
    },
    email: {
      type: String,
    },
    avatar_url: {
      type: String,
    },
    accessToken: {
      type: String, // optional: store GitHub token if needed
    },
  },
  { timestamps: true }
);

export default mongoose.model("User", userSchema);
