import { Router } from "express";

import {
    getMe,
    login,
    loginGoogle,
    logout,
    refresh,
    register,
} from "../controllers/authController.js";

import authMiddleware from "../middlewares/authMiddleware.js";

const router = Router();

router.post("/register", register);
router.post("/login", login);
router.post("/google", loginGoogle);
router.post("/refresh", refresh);
router.post("/logout", logout);
router.get("/me", authMiddleware, getMe);

export default router;
