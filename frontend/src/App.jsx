import { useState } from "react";
import Signup from "./components/Signup";
import Login from "./components/Login";
import Chat from "./components/Chat";

export default function App() {
  const [page, setPage] = useState("login"); // login / signup / chat
  const [user, setUser] = useState({ userId: "", name: "" });

  // function to login successfully
  const handleLoginSuccess = (userId, name) => {
    setUser({ userId, name });
    setPage("chat");
  };

  // function to navigate to signup page
  const goToSignup = () => setPage("signup");

  // function to navigate to login page
  const goToLogin = () => setPage("login");

  if (page === "signup") return <Signup onLogin={goToLogin} />;
  if (page === "login") return <Login onLoginSuccess={handleLoginSuccess} onNavigateSignup={goToSignup} />;
  if (page === "chat") return <Chat userId={user.userId} name={user.name} />;

  return null;
}
