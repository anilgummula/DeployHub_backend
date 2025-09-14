import axios from "axios";
import User from "../models/User.js";
import jwt from "jsonwebtoken";


const githubCallback = async (req, res) => {
  const { code, state } = req.query;

  if (!code) return res.status(400).send("No code provided");

  try {
    // Exchange code for access token
    const tokenRes = await axios.post(
      "https://github.com/login/oauth/access_token",
      {
        client_id: process.env.GITHUB_CLIENT_ID,
        client_secret: process.env.GITHUB_CLIENT_SECRET,
        code,
      },
      {
        headers: { Accept: "application/json" },
      }
    );

    // const accessToken = tokenRes.data.access_token;
    const accessToken = tokenRes.data.access_token;

    if (!accessToken) {
      console.error("❌ No access token received", tokenRes.data);
      return res.status(401).json({ error: "No access token" });
    }

    // console.log("✅ Access token:", accessToken);

    // Fetch user info
    const userRes = await axios.get("https://api.github.com/user", {
      headers: { Authorization: `token ${accessToken}` },
    });


    const githubUser = userRes.data;
    // ✅ Save or update user in DB
    let user = await User.findOne({ githubId: githubUser.id });

    if (!user) {
      user = new User({
        githubId: githubUser.id,
        name: githubUser.name || githubUser.login,
        username: githubUser.login,
        email: githubUser.email || "",
        avatar_url: githubUser.avatar_url,
        accessToken,
      });
    } else {
      // Update existing user (in case avatar or name changed)
      user.name = githubUser.name || githubUser.login;
      user.username = githubUser.login;
      user.email = githubUser.email || "";
      user.avatar_url = githubUser.avatar_url;
      user.accessToken = accessToken;
    }

    await user.save();

    const token = jwt.sign(
    { id: user._id }, 
    process.env.JWT_SECRET, 
    { expiresIn: "7d" }
    );

    // Send user data to frontend
    // console.log("Token response:", tokenRes.data);
    console.log("access token:", accessToken);
// 🚀 Redirect to frontend with user info (or token)
    const userData = userRes.data;
    const redirectUrl = `http://localhost:5173/login/callback?login=success&token=${token}&userData=${encodeURIComponent(JSON.stringify(userData))}`;

    console.log("data: ",userData);
    


    res.redirect(redirectUrl);

    // res.json({ user: userRes.data });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "GitHub OAuth failed" });
  }
};

export default githubCallback;
