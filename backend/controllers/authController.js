 import bcrypt from "bcrypt"
import User from "../models/userModel.js";
import jwt from "jsonwebtoken";
 
 
 // Signup 
 export const SignUp = async (req, res) => {
  try {
    const { name, email, password } = req.body;

    const exist = await User.findOne({ email });
    if (exist) {
      return res.status(400).json({ message: "User exists" });
    }

    const hashpassword = await bcrypt.hash(password, 10);

    const user = await User.create({
      name,
      email,
      password: hashpassword,
      isAdmin: false
    });

    res.json({
      message: "Signup success",
      userId: user._id
    });

  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}


///////// Login

  export const  Login = async (req, res) => {
  try {
    const { email, password } = req.body;

    const user = await User.findOne({ email });
    if (!user) {
      return res.status(400).json({ message: "User not found" });
    }

    const match = await bcrypt.compare(password, user.password);
    if (!match) {
      return res.status(400).json({ message: "Wrong password" });
    }

    // ✅ create JWT
    const token = jwt.sign(
      { userId: user._id },
      "secret123",
      { expiresIn: "7d" }
    );

    res.json({
      message: "Login success",
      token,
      userId: user._id,
      name:user.name
    });

  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}