import mongoose from "mongoose";

const messageSchema= new mongoose.Schema({
    sender:{type:mongoose.Schema.Types.ObjectId, ref:"User"},
    content:{type:"String",require:true},
     status: {
      type: String,
      enum: ["sent", "delivered", "seen"],
      default: "sent"
    },
    receiver:{type:mongoose.Schema.Types.ObjectId, ref:"User"},
    fileUrl: {type:"String",require:true},       // cloudinary URL
    fileType: {type:"String",require:true},
},{timestamps:true})



export default  mongoose.model('Message',messageSchema)