import githubLogin  from '../controllers/auth.controller.js';

import express from'express';
import githubCallback from '../controllers/githubCallback.controller.js';
const router = express.Router();

router.get('/github',githubLogin);
router.get("/github/callback", githubCallback);


export default router;