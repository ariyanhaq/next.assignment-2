import app from "./app";
import config from "./config/env";
import { pool } from "./config/db";
import { initDataBase } from "./config/initDB";

const startServer = async () => {
  try {
    const time = await pool.query(`SELECT NOW()`);
    console.log("Database connected successfully on:", time.rows[0].now);

    await initDataBase();

    app.listen(config.port, () => {
      console.log(`server is running on port ${config.port}`);
    });
  } catch (error) {
    console.error("failed connecting to server", error);
  }
};

startServer();
