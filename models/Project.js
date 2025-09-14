// models/Project.js
import mongoose from "mongoose";

const projectSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User", // Link project to the creator
      required: true,
    },
    title: {
      type: String,
      required: [true, "Project title is required"],
      minlength: [3, "Project title must be at least 3 characters"],
      trim: true,
    },
    description: {
      type: String,
      trim: true,
    },
    has_frontend: {
      type: Boolean,
      default: false,
    },
    has_backend: {
      type: Boolean,
      default: false,
    },
    github_repo_url: {
    frontend: { type: String, trim: true },
    backend: { type: String, trim: true },
    },

    deployment_status: {
      type: String,
      enum: ["deployed", "deploying", "failed", "pending"],
      default: "pending",
    },
  },
  { timestamps: { createdAt: "created_at", updatedAt: "updated_at" } }
);

export default mongoose.model("Project", projectSchema);
