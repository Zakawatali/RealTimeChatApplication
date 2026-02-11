import express from "express";
import { getChatHistory,getAllUser } from "../controllers/messageController.js";

const router = express.Router();

router.get("/:user1/:user2", getChatHistory);
router.get("/getAllUser", getAllUser);
export default router;
