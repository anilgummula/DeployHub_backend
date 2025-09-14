import express from "express";
import getprojects from "../controllers/getProjects.controller.js";
import createProject from "../controllers/createProject.controller.js";
import { authMiddleware } from "../middlewares/auth.js";
import { getProjectById } from "../controllers/getProjectById.controller.js";

const router = express.Router();

// Create new project
router.post("/create",authMiddleware,createProject);
router.get("/",authMiddleware,getprojects);
router.get('/:id',authMiddleware, getProjectById);
router.post('/:id/files',authMiddleware, getProjectById);

export default router;