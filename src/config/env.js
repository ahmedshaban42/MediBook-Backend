import path from "path";
import { config } from "dotenv";

config({ path: path.resolve(`src/config/.${process.env.NODE_ENV || 'dev'}.env`) });