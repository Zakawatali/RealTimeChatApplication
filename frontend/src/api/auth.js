import axios from "axios";

const API = axios.create({ baseURL: "http://localhost:5000/api" });

// Signup
export const signup = (data) => API.post("/auth/signup", data);

// Login
export const login = (data) => API.post("/auth/login", data);
// chat history
export const chatHistory = (userId,receiverId) => API.get(`/message/${userId}/${receiverId}`,
      {
        headers: {
          Authorization: `Bearer ${localStorage.getItem("token")}`
        }
      }
    );


    /////////////////   fetch all registered user

    export const fetchAllUser=()=>API.get("/message/getAllUser",
       {
    headers: {
      Authorization: `Bearer ${localStorage.getItem("token")}`
    }
  }
    );


    ///////////////// sent message picture
  export const uploadFile = (formData) => {
    console.log("the formData in api",formData)
  return API.post("/upload/", formData, {
    headers: {
      Authorization: `Bearer ${localStorage.getItem("token")}`
    }
  });
};

