import Message from "../models/messageModel.js";
import User from "../models/userModel.js"

export const getChatHistory = async (req, res) => {
  const { user1, user2 } = req.params;

  const messages = await Message.find({
    $or: [
      { sender: user1, receiver: user2 },
      { sender: user2, receiver: user1 }
    ]
  }).sort({ createdAt: 1 });

  res.json(messages);
};

////////////get All user
  export const getAllUser =async(req , res)=>{

    const user = await User.find().select("-password")
    res.json(user)


  }