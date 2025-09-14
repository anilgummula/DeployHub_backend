import { GitHub, generateState } from "arctic";
// const {generateState} = require('arctic');
// import { generateState } from 'arctic';
// import github from '../lib/github.js';


const githubLogin = async (req,res)=>{
    
    if(req.user) return res.redirect("/");

    // const clientId = process.env.GITHUB_CLIENT_ID;
    // const clientSecret = process.env.GITHUB_CLIENT_SECRET;
    // const redirectUri =  `${process.env.FRONTEND_URL}/login/callback`


    const github = new GitHub(
    process.env.GITHUB_CLIENT_ID,
    process.env.GITHUB_CLIENT_SECRET,
    "http://localhost:5000/auth/github/callback"
  );
  
    // console.log("clientId:", clientId, typeof clientId);
    // console.log("clientSecret:", clientSecret, typeof clientSecret);
    // console.log("redirectUri:", redirectUri, typeof redirectUri);



    const state = generateState();
    // const scopes = ["user:email"];
    const scopes = ["repo"];
    const authorizationUrl = github.createAuthorizationURL(state, scopes);


    const cookieConfig = {
        httpOnly : true,
        // secure : true,
        // maxAge : OAUTH_EXCHANGE_EXPIRY,
        // secure: process.env.NODE_ENV === "production",
        maxAge: 5 * 60 * 1000, // 5 minutes
        sameSite:"lax",
    }

    res.cookie("github_oauth_state",state,cookieConfig);

    console.log("redirect url: ", authorizationUrl);
    

    res.status(200).json({redirectUrl:authorizationUrl.toString()});
    // try{


    //     return res.status(200).json({data:"login success..."});
    // }
    // catch(error ){
    //     return res.status(500).json({error:error.message});
    // }

}



export default githubLogin;