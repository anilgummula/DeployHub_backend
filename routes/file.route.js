import express from "express";
import multer from "multer";
import { uploadZipAndPush } from "../controllers/file.controller.js";
import { authMiddleware } from "../middlewares/auth.js";

const router = express.Router();

// Multer setup
const upload = multer({ dest: "uploads/" });

// zip upload endpoint

router.post("/:projectId/upload" ,authMiddleware, upload.single("file"), uploadZipAndPush);

export default router;
