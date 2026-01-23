# Serverless API

A serverless Node.js API built with the Serverless Framework.

## Getting Started

### Prerequisites

- Node.js 24.x
- Serverless Framework CLI
- AWS CLI configured (for deployment)

### Installation

```bash
npm install
```

### Development

Run the API locally:

```bash
npm run dev
```

The API will be available at `http://localhost:3000`

### Deployment

Deploy to production:

```bash
npm run deploy
```

Deploy to dev stage:

```bash
npm run deploy-dev-stage
```

### Environment Variables

Create a `.env` file in the root of this app with your environment variables.

## Project Structure

```
serverless-api/
├── src/
│   ├── index.js          # Main Express app and handler
│   ├── db/               # Database related files
│   ├── lib/              # Utility libraries
│   └── migrations/       # Database migrations
├── public/               # Static files
├── serverless.yml        # Serverless Framework configuration
└── package.json
```
