
import { useEffect, useState } from "react";
import { io } from "socket.io-client";
import { chatHistory, fetchAllUser } from "../api/auth";

let socket;

export default function Chat({ userId, name }) {
  const [onlineUsers, setOnlineUsers] = useState([]);
  const [receiverId, setReceiverId] = useState(null);
  const [message, setMessage] = useState("");
  const [messages, setMessages] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isLoadingHistory, setIsLoadingHistory] = useState(false);
  const [error, setError] = useState("");
  const [users, setUsers] = useState([]);
  
  const userName = localStorage.getItem("name");
console.log("the user name is ",userName);


  // ================= SOCKET CONNECT =================
  useEffect(() => {
    socket = io("http://localhost:5001", {
      auth: { token: localStorage.getItem("token") }
    });

    socket.on("connect", () => {
      console.log("Connected:", socket.id);
    });

    socket.on("get_online_users", (users) => {
      const filteredUsers = users.filter(u => u.userId !== userId);
      setOnlineUsers(filteredUsers || []);
    });

    socket.on("receive_message", (payload) => {
      setMessages(prev => [...prev, payload]);
    });

    socket.on("message_saved", (payload) => {
      setMessages(prev => [...prev, payload]);
      setIsLoading(false);
    });

    socket.on("messages_seen", ({ by }) => {
      setMessages(prev =>
        prev.map(m =>
          m.sender === userId && m.receiver === by
            ? { ...m, status: "seen" }
            : m
        )
      );
    });

    return () => socket.disconnect();
  }, [userId]);

  // ================= FETCH HISTORY =================
  useEffect(() => {
    if (receiverId) fetchChatHistory();
  }, [receiverId]);

  useEffect(() => {
    if (!receiverId) return;
    socket.emit("mark_seen", { withUserId: receiverId });
  }, [receiverId]);

  

  const fetchChatHistory = async () => {
    try {
      setIsLoadingHistory(true);
      setError("");

      const response = await chatHistory(userId, receiverId);
      const data = response.data;

      let historyMessages = [];
      if (data.messages) historyMessages = data.messages;
      else if (Array.isArray(data)) historyMessages = data;

      setMessages(historyMessages);
    } catch (err) {
      setError("Failed to load chat history");
      setMessages([]);
    } finally {
      setIsLoadingHistory(false);
    }
  };

  // ================= SEND =================
  const sendMessage = () => {
    if (!message.trim() || !receiverId) return;

    setIsLoading(true);

    socket.emit("private_message", {
      toUserId: receiverId,
      message: message.trim()
    });

    setMessage("");
  };

  // ================= FETCH USERS =================
  useEffect(() => {
    (async () => {
      const res = await fetchAllUser();
      setUsers(res.data);
    })();
  }, []);

  // ================= DATE HELPERS =================
  const formatDayLabel = (dateStr) => {
    const d = new Date(dateStr);
    const today = new Date();
    const yesterday = new Date();
    yesterday.setDate(today.getDate() - 1);

    const isToday = d.toDateString() === today.toDateString();
    const isYesterday = d.toDateString() === yesterday.toDateString();

    if (isToday) return "Today";
    if (isYesterday) return "Yesterday";

    return d.toLocaleDateString(undefined, {
      day: "numeric",
      month: "short",
      year: "numeric"
    });
  };

  // ================= FILTER ACTIVE =================
  const activeMessages = messages
    .filter(m =>
      (m.sender === userId && m.receiver === receiverId) ||
      (m.sender === receiverId && m.receiver === userId)
    )
    .sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt));

  const activeUser = onlineUsers.find(u => u.userId === receiverId);

  // ================= UI =================
  return (
    <div className="flex h-screen bg-gray-100">

      {/* SIDEBAR */}
      <div className="w-1/4 bg-white border-r p-4 flex flex-col">
        <div className="bg-gradient-to-r from-blue-500 to-blue-600 text-white p-4 rounded-lg mb-4">
          <h3 className="font-bold text-lg">{name}</h3>
          <p className="text-xs">🟢 Online</p>
        </div>

        <h2 className="font-bold mb-3 text-gray-700">
          Users ({users.length})
        </h2>

        <div className="flex-1 overflow-y-auto">
          {users
            .filter(u => u._id !== userId)
            .map(u => {
              const isOnline = onlineUsers.some(o => o.userId === u._id);

              return (
                <button
                  key={u._id}
                  onClick={() => setReceiverId(u._id)}
                  className={`w-full text-left p-3 mb-2 rounded flex items-center gap-2 ${
                    receiverId === u._id
                      ? "bg-blue-500 text-white"
                      : "bg-gray-100 hover:bg-gray-200"
                  }`}
                >
                  <span className={`w-2 h-2 rounded-full ${isOnline ? "bg-green-500" : "bg-gray-400"}`}></span>
                  <span>{u.name || u.email}</span>
                </button>
              );
            })}
        </div>
      </div>

      {/* CHAT PANEL */}
      <div className="flex-1 flex flex-col p-4">

        {activeUser && (
          <div className="text-sm text-gray-600 mb-3">
            💬 Chatting with {activeUser.name}
          </div>
        )}

        <div className="flex-1 bg-white rounded p-4 overflow-y-auto shadow-inner mb-3">

          {!receiverId && (
            <p className="text-gray-400 text-center mt-10">
              Select a user to start chatting
            </p>
          )}

          {/* ===== MESSAGE LIST WITH DAY HEADERS ===== */}
          {activeMessages.map((m, i) => {
            const showDayHeader =
              i === 0 ||
              formatDayLabel(activeMessages[i - 1].createdAt) !==
                formatDayLabel(m.createdAt);

            return (
              <div key={i}>

                {/* DAY LABEL */}
                {showDayHeader && (
                  <div className="text-center my-4">
                    <span className="bg-gray-200 text-gray-600 text-xs px-3 py-1 rounded-full">
                      {formatDayLabel(m.createdAt)}
                    </span>
                  </div>
                )}

                {/* MESSAGE BUBBLE */}
                <div className={`mb-3 flex ${m.sender === userId ? "justify-end" : "justify-start"}`}>
                  <div className={`px-4 py-2 rounded-lg max-w-xs ${
                    m.sender === userId
                      ? "bg-green-700 text-white"
                      : "bg-gray-200 text-gray-800"
                  }`}>
                    <p>{m.content}</p>

                    <div className="flex justify-between mt-1 text-xs">
                      <span>
                        {new Date(m.createdAt).toLocaleTimeString()}
                      </span>

                      {m.sender === userId && (
                        <span>
                          {m.status === "sent" && "✓"}
                          {m.status === "delivered" && "✓✓"}
                          {m.status === "seen" && <span className="text-blue-400">✓✓</span>}
                        </span>
                      )}
                    </div>

                  </div>
                </div>

              </div>
            );
          })}
        </div>

        {/* INPUT */}
        <div className="flex gap-2">
          <input
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && sendMessage()}
            disabled={!receiverId}
            className="flex-1 border p-3 rounded"
            placeholder="Type message..."
          />
          <button
            onClick={sendMessage}
            className="bg-blue-500 text-white px-6 rounded"
          >
            Send
          </button>
        </div>

      </div>
    </div>
  );
}
// import { useEffect, useState } from "react";
// import { io } from "socket.io-client";
// import { chatHistory, fetchAllUser, uploadFile } from "../api/auth";
// import axios from "axios";

// let socket;

// export default function Chat({ userId, name }) {
//   const [onlineUsers, setOnlineUsers] = useState([]);
//   const [receiverId, setReceiverId] = useState(null);
//   const [message, setMessage] = useState("");
//   const [messages, setMessages] = useState([]);
//   const [isLoading, setIsLoading] = useState(false);
//   const [isLoadingHistory, setIsLoadingHistory] = useState(false);
//   const [error, setError] = useState("");
//   const [users, setUsers] = useState([]);
//   const [file, setFile] = useState(null);

//   const userName = localStorage.getItem("name");
//   console.log("the user name is ", userName);

//   // ================= SOCKET CONNECT =================
//   useEffect(() => {
//     socket = io("http://localhost:5001", {
//       auth: { token: localStorage.getItem("token") }
//     });

//     socket.on("connect", () => {
//       console.log("Connected:", socket.id);
//     });

//     socket.on("get_online_users", (users) => {
//       const filteredUsers = users.filter(u => u.userId !== userId);
//       setOnlineUsers(filteredUsers || []);
//     });

//     socket.on("receive_message", (payload) => {
//       setMessages(prev => [...prev, payload]);
//     });

//     socket.on("message_saved", (payload) => {
//       setMessages(prev => [...prev, payload]);
//       setIsLoading(false);
//     });

//     socket.on("messages_seen", ({ by }) => {
//       setMessages(prev =>
//         prev.map(m =>
//           m.sender === userId && m.receiver === by
//             ? { ...m, status: "seen" }
//             : m
//         )
//       );
//     });

//     return () => socket.disconnect();
//   }, [userId]);

//   // ================= FETCH HISTORY =================
//   useEffect(() => {
//     if (receiverId) fetchChatHistory();
//   }, [receiverId]);

//   useEffect(() => {
//     if (!receiverId) return;
//     socket.emit("mark_seen", { withUserId: receiverId });
//   }, [receiverId]);

//   const fetchChatHistory = async () => {
//     try {
//       setIsLoadingHistory(true);
//       setError("");

//       const response = await chatHistory(userId, receiverId);
//       const data = response.data;
//       console.log("THE CHAT DATA ID",data)

//       let historyMessages = [];
//       if (data.messages) historyMessages = data.messages;
//       else if (Array.isArray(data)) historyMessages = data;

//       setMessages(data);
//     } catch (err) {
//       setError("Failed to load chat history");
//       setMessages([]);
//     } finally {
//       setIsLoadingHistory(false);
//     }
//   };

//   // ================= SEND MESSAGE =================
//   const sendMessage = async () => {
//     if (!message.trim() && !file) return;
//     if (!receiverId) return;

//     setIsLoading(true);
//     setError("");

//     try {
//       let payload = {};

//       if (file) {
//         // ========== FILE UPLOAD ==========
//         const formData = new FormData();
//         formData.append("file", file);
//         formData.append("receiverId", receiverId);
//         formData.append("senderId", userId);

//         console.log("📁 Uploading file...");
//         try {
//           const res = await uploadFile(formData);
//           console.log("✅ Upload successful:", res.data);

//           // ✅ CREATE COMPLETE PAYLOAD WITH ALL REQUIRED FIELDS
//           payload = {
//             sender: userId,
//             receiver: receiverId,
//             text: null,
//             fileUrl: res.data.fileUrl,
//             fileType: res.data.fileType,
//             fileName: res.data.fileName || file.name,
//             fileSize: res.data.fileSize || file.size,
//             createdAt: res.data.createdAt || new Date(),
//             status: "sent"
//           };

//           console.log("📦 Payload with file:", payload);

//           // Add to messages array BEFORE emitting socket
//           setMessages(prev => [...prev, payload]);

//           // Emit socket event
//           socket.emit("file_message", payload);
//           console.log("📤 Socket event emitted: file_message");

//         } catch (uploadErr) {
//           console.error("❌ Upload error:", uploadErr.response?.data || uploadErr.message);
//           setError(uploadErr.response?.data?.message || "Failed to upload file");
//           setIsLoading(false);
//           return;
//         }

//       } else if (message.trim()) {
//         // ========== TEXT-ONLY MESSAGE ==========
//         payload = {
//           sender: userId,
//           receiver: receiverId,
//           text: message.trim(),
//           fileUrl: null,
//           fileType: null,
//           createdAt: new Date(),
//           status: "sent"
//         };

//         console.log("📝 Text payload:", payload);

//         // Add to messages array BEFORE emitting socket
//         setMessages(prev => [...prev, payload]);

//         // Emit socket event
//         socket.emit("private_message", payload);
//         console.log("📤 Socket event emitted: private_message");
//       }

//       // Clear inputs
//       setMessage("");
//       setFile(null);
//       console.log("✨ Message sent successfully!");

//     } catch (err) {
//       console.error("❌ Send message error:", err);
//       setError("Failed to send message");
//     } finally {
//       setIsLoading(false);
//     }
//   };

//   // ================= FETCH USERS =================
//   useEffect(() => {
//     (async () => {
//       const res = await fetchAllUser();
//       setUsers(res.data);
//     })();
//   }, []);

//   // ================= DATE HELPERS =================
//   const formatDayLabel = (dateStr) => {
//     const d = new Date(dateStr);
//     const today = new Date();
//     const yesterday = new Date();
//     yesterday.setDate(today.getDate() - 1);

//     const isToday = d.toDateString() === today.toDateString();
//     const isYesterday = d.toDateString() === yesterday.toDateString();

//     if (isToday) return "Today";
//     if (isYesterday) return "Yesterday";

//     return d.toLocaleDateString(undefined, {
//       day: "numeric",
//       month: "short",
//       year: "numeric"
//     });
//   };

//   // ================= FILTER ACTIVE =================
//   const activeMessages = messages
//     .filter(m =>
//       (m.sender === userId && m.receiver === receiverId) ||
//       (m.sender === receiverId && m.receiver === userId)
//     )
//     .sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt));

//   const activeUser = onlineUsers.find(u => u.userId === receiverId);

//   // ================= UI =================
//   return (
//     <div className="flex h-screen bg-gray-100">

//       {/* SIDEBAR */}
//       <div className="w-1/4 bg-white border-r p-4 flex flex-col">
//         <div className="bg-gradient-to-r from-blue-500 to-blue-600 text-white p-4 rounded-lg mb-4">
//           <h3 className="font-bold text-lg">{name}</h3>
//           <p className="text-xs">🟢 Online</p>
//         </div>

//         <h2 className="font-bold mb-3 text-gray-700">
//           Users ({users.length})
//         </h2>

//         <div className="flex-1 overflow-y-auto">
//           {users
//             .filter(u => u._id !== userId)
//             .map(u => {
//               const isOnline = onlineUsers.some(o => o.userId === u._id);

//               return (
//                 <button
//                   key={u._id}
//                   onClick={() => setReceiverId(u._id)}
//                   className={`w-full text-left p-3 mb-2 rounded flex items-center gap-2 ${
//                     receiverId === u._id
//                       ? "bg-blue-500 text-white"
//                       : "bg-gray-100 hover:bg-gray-200"
//                   }`}
//                 >
//                   <span className={`w-2 h-2 rounded-full ${isOnline ? "bg-green-500" : "bg-gray-400"}`}></span>
//                   <span>{u.name || u.email}</span>
//                 </button>
//               );
//             })}
//         </div>
//       </div>

//       {/* CHAT PANEL */}
//       <div className="flex-1 flex flex-col p-4">

//         {activeUser && (
//           <div className="text-sm text-gray-600 mb-3">
//             💬 Chatting with {activeUser.name}
//           </div>
//         )}

//         <div className="flex-1 bg-white rounded p-4 overflow-y-auto shadow-inner mb-3">

//           {!receiverId && (
//             <p className="text-gray-400 text-center mt-10">
//               Select a user to start chatting
//             </p>
//           )}

//           {/* Error message display */}
//           {error && (
//             <div className="bg-red-100 text-red-700 p-3 rounded mb-3 text-sm">
//               {error}
//             </div>
//           )}

//           {/* ===== MESSAGE LIST WITH DAY HEADERS ===== */}
//           {activeMessages.map((m, i) => {
//             const showDayHeader =
//               i === 0 ||
//               formatDayLabel(activeMessages[i - 1].createdAt) !==
//                 formatDayLabel(m.createdAt);

//             return (
//               <div key={i}>

//                 {/* DAY LABEL */}
//                 {showDayHeader && (
//                   <div className="text-center my-4">
//                     <span className="bg-gray-200 text-gray-600 text-xs px-3 py-1 rounded-full">
//                       {formatDayLabel(m.createdAt)}
//                     </span>
//                   </div>
//                 )}

//                 {/* MESSAGE BUBBLE */}
//                 <div className={`mb-3 flex ${m.sender === userId ? "justify-end" : "justify-start"}`}>
//                   <div className={`px-4 py-2 rounded-lg max-w-xs ${
//                     m.sender === userId
//                       ? "bg-green-700 text-white"
//                       : "bg-gray-200 text-gray-800"
//                   }`}>

//                     {/* ===== Show text ===== */}
//                     {m.text && <p>{m.text}</p>}

//                     {/* ===== Show image ===== */}
//                     {m.fileType === "image" && m.fileUrl && (
//                       <img src={m.fileUrl} alt="" className="w-40 rounded mt-1" />
//                     )}

//                     {/* ===== Show PDF ===== */}
//                     {m.fileType === "pdf" && m.fileUrl && (
//                       <a
//                         href={m.fileUrl}
//                         target="_blank"
//                         rel="noreferrer"
//                         className="text-blue-600 underline mt-1 block"
//                       >
//                         📄 {m.fileName || "View PDF"}
//                       </a>
//                     )}

//                     {/* ===== File name for other types ===== */}
//                     {m.fileName && !m.text && !m.fileType && (
//                       <p className="text-sm">📎 {m.fileName}</p>
//                     )}

//                     {/* ===== Time & Status ===== */}
//                     <div className="flex justify-between mt-1 text-xs gap-2">
//                       <span>
//                         {new Date(m.createdAt).toLocaleTimeString()}
//                       </span>

//                       {m.sender === userId && (
//                         <span>
//                           {m.status === "sent" && "✓"}
//                           {m.status === "delivered" && "✓✓"}
//                           {m.status === "seen" && <span className="text-blue-400">✓✓</span>}
//                         </span>
//                       )}
//                     </div>

//                   </div>
//                 </div>

//               </div>
//             );
//           })}
//         </div>

//         {/* INPUT */}
//         <div className="flex gap-2">
//           <input
//             value={message}
//             onChange={(e) => setMessage(e.target.value)}
//             onKeyDown={(e) => e.key === "Enter" && sendMessage()}
//             disabled={!receiverId}
//             className="flex-1 border p-3 rounded"
//             placeholder="Type message..."
//           />

//           {/* File Input */}
//           <input
//             type="file"
//             accept="image/*,.pdf"
//             onChange={(e) => setFile(e.target.files[0])}
//             disabled={!receiverId}
//             className="border p-2 rounded"
//           />

//           <button
//             onClick={sendMessage}
//             disabled={isLoading || !receiverId}
//             className="bg-blue-500 text-white px-6 rounded disabled:bg-gray-400"
//           >
//             {isLoading ? "Sending..." : "Send"}
//           </button>
//         </div>

//       </div>
//     </div>
//   );
// }