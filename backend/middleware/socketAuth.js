import jwt from "jsonwebtoken";

export const socketAuth = (socket, next) => {
  try {
    const token = socket.handshake.auth.token;

    if (!token) return next(new Error("No token"));

    const decoded = jwt.verify(token, "secret123");

    socket.userId = decoded.userId; // attach userId to socket
    next();
  } catch (err) {
    next(new Error("Invalid token"));
  }
};
