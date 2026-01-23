/**
 * CLI utility to store database URLs in AWS Systems Manager Parameter Store
 *
 * USAGE:
 *   tsx src/cli/putSecrets.js <stage> <dbUrl>
 *
 * EXAMPLES:
 *   # Store database URL for dev stage
 *   tsx src/cli/putSecrets.js dev postgresql://user:pass@host/dbname
 *
 *   # Store database URL for staging
 *   tsx src/cli/putSecrets.js staging postgresql://user:pass@host/dbname
 *
 * PARAMETERS:
 *   <stage>  - Deployment stage (dev, staging, etc.). Note: 'prod' is blocked for safety.
 *   <dbUrl>  - Full PostgreSQL connection string
 *
 * SECURITY:
 *   - Production (prod) stage is automatically blocked to prevent accidental overwrites
 *   - Values are stored as SecureString in SSM (encrypted at rest)
 *   - Parameter path: /serverless-nodejs-api/{stage}/database-url
 *
 * REQUIREMENTS:
 *   - AWS credentials configured (via AWS CLI, environment variables, or IAM role)
 *   - IAM permissions: ssm:PutParameter on the parameter path
 *   - Region: us-east-1 (configured in secrets.js)
 *
 * USE CASES:
 *   - CI/CD pipelines (GitHub Actions, etc.) to set database URLs
 *   - Local development setup for non-prod environments
 *   - Migrating database URLs between environments
 */
const secrets = require("../lib/secrets");
require("dotenv").config();

const args = process.argv.slice(2);

if (args.length !== 2) {
  console.log("Usage: tsx src/cli/putSecrets.js <stage> <dbUrl>");
  process.exit(1);
}

if (require.main === module) {
  console.log("Updating database URL");
  const [stage, dbUrl] = args;
  secrets
    .putDatabaseUrl(stage, dbUrl)
    .then((val) => {
      console.log(val);
      console.log("Secret set");
      process.exit(0);
    })
    .catch((err) => {
      console.log(`Secret not set ${err}`);
      process.exit(1);
    });
}
