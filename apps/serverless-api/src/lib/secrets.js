// AWS SDK v3 imports for Systems Manager Parameter Store
// SSM is used to securely store and retrieve secrets like database connection strings
const {
  SSMClient,
  GetParameterCommand,
  PutParameterCommand,
} = require("@aws-sdk/client-ssm");

// AWS region where the SSM parameters are stored
const AWS_REGION = "us-east-1";

// Current deployment stage (dev, prod, etc.) from environment variable, defaults to 'prod'
const STAGE = process.env.STAGE || "prod";

/**
 * Retrieves the database URL from environment variable (local) or AWS SSM Parameter Store (production)
 * @returns {Promise<string>} The decrypted database connection string
 *
 * For local development: Uses DATABASE_URL from .env file
 * For production: Fetches from SSM Parameter Store at /serverless-nodejs-api/{STAGE}/database-url
 */
async function getDatabaseUrl() {
  // For local development, use DATABASE_URL from environment variables
  // This avoids needing AWS credentials when running serverless offline
  if (process.env.DATABASE_URL) {
    return process.env.DATABASE_URL;
  }

  // For production/Lambda, fetch from AWS SSM Parameter Store
  // Construct the SSM parameter path based on the current stage
  const DATABASE_URL_SSM_PARAM = `/serverless-nodejs-api/${STAGE}/database-url`;

  // Create an SSM client configured for the specified AWS region
  const client = new SSMClient({ region: AWS_REGION });

  // Prepare the parameter request data
  const paramStoreData = {
    Name: DATABASE_URL_SSM_PARAM, // Full path to the parameter
    WithDecryption: true, // Decrypt SecureString parameters
  };

  // Create the GetParameter command
  const command = new GetParameterCommand(paramStoreData);

  // Send the command to AWS and wait for the result
  const result = await client.send(command);

  // Return the decrypted parameter value (the database URL)
  return result.Parameter.Value;
}

/**
 * Stores a database URL in AWS Systems Manager Parameter Store
 * @param {string} stage - The deployment stage (dev, staging, etc.)
 * @param {string} dbUrlVal - The database connection string to store
 * @returns {Promise} The result from AWS SSM
 *
 * Safety: This function prevents storing values in production to avoid accidental overwrites
 */
async function putDatabaseUrl(stage, dbUrlVal) {
  // Use provided stage or default to 'dev'
  const paramStage = stage ? stage : "dev";

  // Safety check: Prevent storing database URLs in production
  // This avoids accidentally overwriting production credentials
  if (paramStage === "prod") {
    return;
  }

  // Validate that a database URL value was provided
  if (!dbUrlVal) {
    return;
  }

  // Construct the SSM parameter path for the specified stage
  const DATABASE_URL_SSM_PARAM = `/serverless-nodejs-api/${paramStage}/database-url`;

  // Create an SSM client
  const client = new SSMClient({ region: AWS_REGION });

  // Prepare the parameter data for storage
  const paramStoreData = {
    Name: DATABASE_URL_SSM_PARAM, // Full path to the parameter
    Value: dbUrlVal, // The database URL to store
    Type: "SecureString", // Encrypt the value at rest
    Overwrite: true, // Allow updating existing parameters
  };

  // Create the PutParameter command
  const command = new PutParameterCommand(paramStoreData);

  // Send the command to AWS to store the parameter
  const result = await client.send(command);

  return result;
}

// Export the functions for use in other modules
module.exports.getDatabaseUrl = getDatabaseUrl;
module.exports.putDatabaseUrl = putDatabaseUrl;
