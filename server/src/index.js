import { app } from "./app.js";
import { env } from "./config/env.js";
import { connectMongo } from "./utils/mongo.js";

const start = async () => {
  try {
    await connectMongo(env.mongodbUri);
    app.listen(env.port, () => {
      console.log(`Curalink server listening on http://localhost:${env.port}`);
    });
  } catch (error) {
    console.error("Failed to start server:", error);
    process.exit(1);
  }
};

start();
