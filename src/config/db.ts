import config from "./env";
import pg from "pg";
const { Pool } = pg;
export const pool = new Pool({
  connectionString: config.connection_string,
});
