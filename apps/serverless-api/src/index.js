const serverless = require("serverless-http");
const express = require("express");
const app = express();
const crud = require("./db/crud");

const { getDbClient } = require("./db/clients");

const STAGE = process.env.STAGE || "prod";

// const DATABASE_URL_SSM_PARAM = `/serverless-nodejs-api/${STAGE}/database-url`;
// const AWS_REGION = "us-east-1";

app.use(express.json());

// async function getDbClient() {
//   // For local development, use DATABASE_URL from environment
//   if (process.env.DATABASE_URL) {
//     neonConfig.fetchConnectionCache = true;
//     const sql = neon(process.env.DATABASE_URL);
//     return sql;
//   }

//   // For production, fetch from SSM Parameter Store
//   const ssmClient = new SSMClient({ region: AWS_REGION });
//   const command = new GetParameterCommand({
//     Name: DATABASE_URL_SSM_PARAM,
//     WithDecryption: true,
//   });
//   const parameterStoreData = await ssmClient.send(command);

//   neonConfig.fetchConnectionCache = true;
//   const sql = neon(parameterStoreData.Parameter.Value);
//   return sql;
// }

// Commented out - alternative approach using db/clients.js
app.get("/", async (req, res, next) => {
  try {
    const db = await getDbClient();
    const [results] = await db`select now();`;
    return res.status(200).json({
      message: "healthy",
      stage: STAGE,
      results: results.now,
    });
  } catch (error) {
    return res.status(500).json({
      error: "Database connection failed",
      message: error.message,
    });
  }
});

app.get("/health", (req, res, next) =>
  res.status(200).json({
    status: "healthy",
    stage: STAGE,
  })
);

app.get("/api/leads", async (req, res) => {
  const results = await crud.listLeads();
  return res.status(200).json({
    results,
  });
});

app.use((req, res, next) =>
  res.status(404).json({
    error: "Not Found",
  })
);

module.exports.app = app;
module.exports.handler = serverless(app);
