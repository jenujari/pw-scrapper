import express from "express";
import bodyParser from "body-parser";
import cors from "cors";
import dotenv from "dotenv";
import { rootRouter } from "./routes/rootRouter";

// load .env into process.env
dotenv.config();

const port = process.env.PORT ? parseInt(process.env.PORT, 10) : 3000;

const app = express();

app.use(cors());
app.use(bodyParser.json());
app.use(bodyParser.urlencoded({ extended: true }));
app.use("/", rootRouter);

app.listen(port, () => {
  console.log(`Example app listening on port ${port}`);
});
