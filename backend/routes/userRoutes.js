import express from "express";


import {SignUp,Login} from "../controllers/authController.js"


const router = express.Router();


// ================= SIGNUP =================

router.post("/signup",SignUp);


// ================= LOGIN =================

router.post("/login",Login);

export default router;
