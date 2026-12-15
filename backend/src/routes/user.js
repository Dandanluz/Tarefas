import { Router } from "express";

import { updateUser } from "../controllers/userController.js";

import authMiddleware from "../middlewares/authMiddleware.js";

const userRouter = Router();

userRouter.use(authMiddleware);
userRouter.put("/:id", updateUser);

export default userRouter;
