// import http from "http";
// import { Server } from "socket.io";
// import mongoose from "mongoose";
// import jwt from "jsonwebtoken";
// import {socketAuth} from "./middleware/socketAuth.js"
// import {DBconnect} from "./config/db.js"
// import User from "./models/userModel.js";


// import Message from "./models/messageModel.js";

// // ================= DB CONNECT =================
// DBconnect();

// // ================= HTTP SERVER =================

// const server = http.createServer();

// const io = new Server(server, {
//   cors: {
//     origin: "http://localhost:5173",
//     methods: ["GET", "POST"]
//   }
// });


// // ================= SOCKET AUTH MIDDLEWARE =================

// io.use(socketAuth);


// // ================= ONLINE USERS =================
// // userId → socketId

// const onlineUsers = new Map();


// // ================= SOCKET CONNECTION =================

// io.on("connection", async (socket) => {

//   console.log("User connected:", socket.userId);

//   // store online
//   const user = await User.findById(socket.userId).select("name");

// onlineUsers.set(socket.userId, {
//   socketId: socket.id,
//   name: user.name
// });


//   // broadcast online list
//   io.emit(
//   "get_online_users",
//   Array.from(onlineUsers.entries()).map(([userId, data]) => ({
//     userId,
//     name: data.name
//   }))
// );



//   // ============ PRIVATE MESSAGE ============

//   socket.on("private_message", async ({ toUserId, message }) => {
//     try {

//       // save in DB
//       const msgDoc = await Message.create({
//         sender: socket.userId,
//         receiver: toUserId,
//         content: message
//       });
//       console.log("The save message is ",msgDoc)
//       const payload = {
//         _id: msgDoc._id,
//         sender: socket.userId,
//         receiver: toUserId,
//         content: message,
//         createdAt: msgDoc.createdAt
//       };

//       // send to receiver if online
//       const receiver = onlineUsers.get(toUserId);

//             if (receiver) {
//             io.to(receiver.socketId).emit("receive_message", payload);
//             }


//       // optional: ack to sender
//       socket.emit("message_saved", payload);

//     } catch (err) {
//       console.log("Message error:", err.message);
//     }
//   });


//   // ============ DISCONNECT ============

//   socket.on("disconnect", () => {
//     console.log("User disconnected:", socket.userId);

//     onlineUsers.delete(socket.userId);

//     io.emit("get_online_users", Array.from(onlineUsers.keys()));
//   });

// });


// // ================= START =================
// const PORT=5001;
// server.listen(PORT, () => {
//   console.log(`Socket Server running on port ${PORT}`);
// });
import http from "http";
import { Server } from "socket.io";
import mongoose from "mongoose";
import jwt from "jsonwebtoken";
import {socketAuth} from "./middleware/socketAuth.js"
import {DBconnect} from "./config/db.js"
import User from "./models/userModel.js";
import Message from "./models/messageModel.js";

// ================= DB CONNECT =================
DBconnect();

// ================= HTTP SERVER =================
const server = http.createServer();

const io = new Server(server, {
  cors: {
    origin: "http://localhost:5173",
    methods: ["GET", "POST"]
  }
});

// ================= SOCKET AUTH MIDDLEWARE =================
io.use(socketAuth);

// ================= ONLINE USERS =================
// userId → socketId
const onlineUsers = new Map();

// ================= SOCKET CONNECTION =================
io.on("connection", async (socket) => {

  console.log("User connected:", socket.userId);

  // store online
  const user = await User.findById(socket.userId).select("name");

  onlineUsers.set(socket.userId, {
    socketId: socket.id,
    name: user.name
  });

  // broadcast online list
  io.emit(
    "get_online_users",
    Array.from(onlineUsers.entries()).map(([userId, data]) => ({
      userId,
      name: data.name
    }))
  );

  // ============ PRIVATE MESSAGE ============
  socket.on("private_message", async ({ toUserId, message }) => {
    try {


       const receiver = onlineUsers.get(toUserId);

        let status = "sent";

        if (receiver) status = "delivered";
      // save in DB
      const msgDoc = await Message.create({
        sender: socket.userId,
        receiver: toUserId,
        content: message,
        status
      });
      console.log("The save message is ", msgDoc)
      
      const payload = {
        _id: msgDoc._id,
        sender: socket.userId,
        receiver: toUserId,
        content: message,
        createdAt: msgDoc.createdAt,
        status
      };



      if (receiver) {
        io.to(receiver.socketId).emit("receive_message", payload);
      }

      // optional: ack to sender
      socket.emit("message_saved", payload);

    } catch (err) {
      console.log("Message error:", err.message);
    }
  });
  ///////// snet picture and pdfs
  socket.on("file_message", async ({ toUserId, fileUrl, fileType }) => {

  const msg = await Message.create({
    sender: socket.userId,
    receiver: toUserId,
    fileUrl,
    fileType
  });
   console.log("the message is",msg)
  const receiver = onlineUsers.get(toUserId);

  if (receiver) {
    io.to(receiver.socketId).emit("receive_message", msg);
  }

  socket.emit("message_saved", msg);
});

  
  
  /////////////////mark seen
    
    socket.on("mark_seen", async ({ withUserId }) => {

  // update all delivered messages → seen
  await Message.updateMany(
    {
      sender: withUserId,
      receiver: socket.userId,
      status: { $ne: "seen" }
    },
    { status: "seen" }
  );

  // notify sender if online
  const sender = onlineUsers.get(withUserId);

  if (sender) {
    io.to(sender.socketId).emit("messages_seen", {
      by: socket.userId
    });
  }

});


  // ============ DISCONNECT ============
  socket.on("disconnect", () => {
    console.log("User disconnected:", socket.userId);

    onlineUsers.delete(socket.userId);

    // ✅ FIX: Broadcast correct format with userId and name
    io.emit("get_online_users", 
      Array.from(onlineUsers.entries()).map(([userId, data]) => ({
        userId,
        name: data.name
      }))
    );
  });

});

// ================= START =================
const PORT = 5001;
server.listen(PORT, () => {
  console.log(`Socket Server running on port ${PORT}`);
});