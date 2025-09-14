import 'dotenv/config';
import express from 'express';
import cookieParser from 'cookie-parser';
import bodyParser from 'body-parser';
import cors from 'cors';
import authRoute from './routes/auth.route.js';
import projectRoute from './routes/project.route.js';

import fileRoute from './routes/file.route.js';

import connectDB from "./config/db.js";
// Connect Database
connectDB();

const PORT = process.env.PORT || 5000;
const app = express();



app.use(express.json());
app.use(cookieParser());
app.use(cors())
// app.use(bodyParser.json());


app.use('/auth',authRoute);
app.use('/project',projectRoute);
app.use('/file',fileRoute);


app.get('/',(req,res)=>{
    res.send("hello hi brother...");
})




app.listen(PORT,()=>{
    console.log(`Server live at port ${PORT}`);
})