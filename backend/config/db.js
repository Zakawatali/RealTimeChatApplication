import mongoose from "mongoose";

export const DBconnect = ()=>{
    mongoose.connect("mongodb://127.0.0.1:27017/chatapp")
    .then(()=>console.log("MongoDB connected"))
}