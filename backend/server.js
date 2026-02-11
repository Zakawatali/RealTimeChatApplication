import express from "express";
import dotenv from "dotenv";
dotenv.config();
import cors from "cors";
import {DBconnect} from "./config/db.js"
import userRoutes from "./routes/userRoutes.js"
import messageRoutes from "./routes/messageRoutes.js"
import uploadRoutes from "./routes/uploadRoutes.js";

const app = express();
app.use(cors({
  origin:"*"
}));

DBconnect();

console.log("ENV CHECK:", process.env.CLOUD_NAME);

app.use(express.json())
app.use("/api/auth",userRoutes)
app.use("/api/message",messageRoutes)

app.use("/api/upload", uploadRoutes);


const PORT = 5000;
app.listen(PORT, () => console.log(`Server running on port ${PORT}`));