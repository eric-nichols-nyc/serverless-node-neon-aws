# Serverless Node.js API with AWS Lambda & Neon Postgres

A serverless REST API built with Node.js, Express, AWS Lambda, and Neon Postgres. This API demonstrates a production-ready serverless architecture with database integration, input validation, and secure secrets management.

## Overview

This API is designed to run as a serverless function on AWS Lambda using the Serverless Framework. It provides REST endpoints for managing leads (email submissions) with full CRUD operations, input validation, and database persistence using Neon's serverless Postgres database.

## Architecture

The API follows a serverless architecture pattern:

```
HTTP Request → API Gateway → AWS Lambda → Express App → Neon Postgres
```

- **API Gateway**: AWS HTTP API routes all requests to the Lambda function
- **AWS Lambda**: Runs the Express application using `serverless-http`
- **Express**: Handles routing, middleware, and request/response logic
- **Neon Postgres**: Serverless PostgreSQL database for data persistence
- **AWS Systems Manager (SSM)**: Stores encrypted database connection strings

## Tech Stack

- **Runtime**: Node.js 20.x
- **Framework**: Express.js 4.x
- **Serverless**: Serverless Framework 3.x
- **Database**: Neon Postgres (serverless PostgreSQL)
- **ORM**: Drizzle ORM
- **Validation**: Zod
- **Secrets Management**: AWS Systems Manager Parameter Store
- **Deployment**: AWS Lambda + API Gateway

## Project Structure

```
serverless-nodejs-api/
├── src/
│   ├── index.js              # Main Express app and Lambda handler
│   ├── db/
│   │   ├── clients.js        # Database connection management
│   │   ├── schemas.js        # Drizzle ORM table definitions
│   │   ├── crud.js           # Database operations (create, read, list)
│   │   └── validators.js     # Input validation using Zod
│   ├── lib/
│   │   └── secrets.js        # AWS SSM Parameter Store integration
│   ├── cli/
│   │   ├── migrator.js       # Database migration runner
│   │   └── putSecrets.js     # Utility to store secrets in SSM
│   └── migrations/           # Drizzle migration files
├── api/
│   └── index.js              # Vercel-compatible entry point
├── serverless.yml            # Serverless Framework configuration
├── drizzle.config.js         # Drizzle ORM configuration
├── package.json              # Dependencies and scripts
└── vercel.json               # Vercel deployment configuration
```

## How It Works

### 1. Request Flow

When a request arrives:

1. **API Gateway** receives the HTTP request and routes it to the Lambda function
2. **Lambda** invokes the handler function (`src/index.handler`)
3. **serverless-http** wraps the Express app and converts Lambda events to Express requests
4. **Express** processes the request through middleware and routes
5. **Route Handler** executes the appropriate endpoint logic
6. **Database Layer** connects to Neon Postgres and performs operations
7. **Response** is returned through the same chain back to the client

### 2. Database Connection

The API uses Neon's serverless Postgres driver with connection pooling:

- **Connection String**: Retrieved from AWS SSM Parameter Store at runtime
- **Connection Caching**: Enabled via `neonConfig.fetchConnectionCache = true` for better performance
- **Drizzle ORM**: Provides type-safe database queries and migrations
- **Connection Path**: `secrets.js` → `clients.js` → `crud.js`

The database connection is established on-demand for each request, leveraging Neon's serverless architecture which automatically scales connections.

### 3. Secrets Management

Database credentials are stored securely in AWS Systems Manager Parameter Store:

- **Parameter Path**: `/serverless-nodejs-api/{STAGE}/database-url`
- **Encryption**: Stored as `SecureString` type
- **IAM Permissions**: Lambda execution role has SSM read permissions
- **Retrieval**: Happens at runtime via `secrets.getDatabaseUrl()`

This approach ensures:
- No hardcoded credentials in code
- Environment-specific configurations (dev/prod)
- Automatic decryption by AWS
- Audit trail via CloudTrail

### 4. Input Validation

All POST requests are validated using Zod schemas:

- **Schema Definition**: Defined in `src/db/validators.js`
- **Validation Flow**: Request body → Zod schema → Validated data or error
- **Error Handling**: Returns 400 status with descriptive error messages
- **Type Safety**: Ensures data integrity before database operations

### 5. Database Operations

CRUD operations are abstracted in `src/db/crud.js`:

- **Create**: `newLead()` - Inserts a new lead with email
- **Read**: `getLead(id)` - Retrieves a single lead by ID
- **List**: `listLeads()` - Returns the 10 most recent leads, ordered by creation date

All operations use Drizzle ORM for type-safe queries and automatic SQL generation.

## API Endpoints

### `GET /`
Health check endpoint that returns:
- Database latency (delta between client and database time)
- Current deployment stage

**Response:**
```json
{
  "delta": 0.023,
  "stage": "prod"
}
```

### `GET /path`
Simple test endpoint returning a hello message.

**Response:**
```json
{
  "message": "Hello from path!"
}
```

### `GET /api/leads`
Retrieves the 10 most recent leads from the database.

**Response:**
```json
{
  "results": [
    {
      "id": 1,
      "email": "user@example.com",
      "description": "This is my comment",
      "createdAt": "2024-01-15T10:30:00.000Z"
    }
  ]
}
```

### `POST /api/leads`
Creates a new lead entry.

**Request Body:**
```json
{
  "email": "user@example.com"
}
```

**Success Response (201):**
```json
{
  "results": {
    "id": 1,
    "email": "user@example.com",
    "description": "This is my comment",
    "createdAt": "2024-01-15T10:30:00.000Z"
  }
}
```

**Error Response (400):**
```json
{
  "message": "Invalid email, please try again."
}
```

### `*` (Catch-all)
Returns 404 for any unmatched routes.

**Response:**
```json
{
  "error": "Not Found"
}
```

## Database Schema

The `leads` table structure:

```sql
CREATE TABLE leads (
  id SERIAL PRIMARY KEY NOT NULL,
  email TEXT NOT NULL,
  description TEXT DEFAULT 'This is my comment',
  created_at TIMESTAMP DEFAULT NOW()
);
```

## Development

### Prerequisites

- Node.js 20.x
- AWS CLI configured with appropriate credentials
- Access to AWS SSM Parameter Store
- Neon Postgres database

### Local Development

1. **Install Dependencies**
   ```bash
   npm install
   ```

2. **Set Up Environment Variables**
   Create a `.env` file:
   ```env
   DATABASE_URL=postgresql://user:password@host/database
   STAGE=dev
   DEBUG=1
   ```

3. **Store Database URL in SSM (for Lambda)**
   ```bash
   # Use the putSecrets.js utility or AWS CLI
   aws ssm put-parameter \
     --name "/serverless-nodejs-api/dev/database-url" \
     --value "postgresql://..." \
     --type "SecureString" \
     --region us-east-2
   ```

4. **Run Migrations**
   ```bash
   npm run migrate
   ```

5. **Start Local Server**
   ```bash
   npm run dev
   ```
   The API will be available at `http://localhost:3000`

### Database Migrations

Migrations are managed using Drizzle ORM:

1. **Generate Migration**
   ```bash
   npm run generate
   ```
   This creates migration files in `src/migrations/` based on schema changes.

2. **Run Migrations**
   ```bash
   npm run migrate
   ```
   This executes pending migrations against the database.

The migrator uses a connection pool with transaction support, ensuring migrations are atomic.

## Deployment

### Deploy to Production

```bash
npm run deploy
```

This deploys to the `prod` stage in the `us-east-2` region.

### Deploy to Development

```bash
npm run deploy-dev-stage
```

### Get Deployment Info

```bash
npm run info
```

### Remove Deployment

```bash
npm run remove
```

## Configuration

### Serverless Framework (`serverless.yml`)

- **Service**: `serverless-nodejs-api`
- **Runtime**: `nodejs20.x`
- **Region**: `us-east-2` (configurable)
- **Handler**: `src/index.handler`
- **Events**: HTTP API Gateway with catch-all route (`*`)

### IAM Permissions

The Lambda execution role requires:
- SSM Parameter Store read permissions
- CloudWatch Logs write permissions
- VPC access (if database is in VPC)

See `reference/serverless-iam-policy.md` for the complete IAM policy.

### Environment Variables

- `STAGE`: Deployment stage (dev/prod), defaults to "prod"
- `DEBUG`: Enable debug logging (0/1), defaults to 0

## Vercel Deployment

The API also supports deployment to Vercel via the `api/index.js` entry point. The `vercel.json` configuration routes all `/api/*` requests to the Express app.

## Performance Considerations

- **Connection Pooling**: Neon's serverless driver handles connection pooling automatically
- **Connection Caching**: Enabled to reduce connection overhead
- **Cold Starts**: First request may experience ~1-2s latency
- **Warm Starts**: Subsequent requests are typically <100ms
- **Database Queries**: Optimized with Drizzle ORM and proper indexing

## Security

- ✅ Database credentials stored in AWS SSM (encrypted)
- ✅ Input validation on all POST requests
- ✅ SQL injection protection via Drizzle ORM
- ✅ HTTPS enforced by API Gateway
- ✅ IAM role-based access control
- ✅ Environment-specific secrets

## Monitoring & Debugging

- **CloudWatch Logs**: All Lambda logs are automatically sent to CloudWatch
- **Debug Mode**: Set `DEBUG=1` environment variable for verbose logging
- **Error Handling**: All errors are caught and returned as JSON responses
- **Database Latency**: Health endpoint (`/`) reports database connection latency

## Troubleshooting

### Database Connection Issues

1. Verify SSM parameter exists: `/serverless-nodejs-api/{STAGE}/database-url`
2. Check IAM permissions for SSM access
3. Verify database URL format and credentials
4. Check Neon database is active and accessible

### Migration Issues

1. Ensure database URL is correct in environment
2. Check migration files are in `src/migrations/`
3. Verify database user has CREATE/ALTER permissions
4. Review migration logs for specific SQL errors

### Deployment Issues

1. Verify AWS credentials are configured
2. Check IAM permissions match the policy in `reference/`
3. Ensure region matches in `serverless.yml` and AWS CLI
4. Review CloudFormation stack events in AWS Console

## License

See the main repository license file.
