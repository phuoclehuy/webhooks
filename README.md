# Webhook Receiver Service

A production-ready webhook receiver service built with **NestJS** and **TypeScript**.

## 🚀 Features

- **Input Validation** - Strict validation with class-validator
- **Secure ID Generation** - UUID v4 for unique, unpredictable IDs
- **Persistent Storage** - SQLite database (easily switchable to PostgreSQL)
- **API Key Authentication** - Protected read endpoints
- **Rate Limiting** - Configurable request throttling
- **Payload Size Limits** - Protection against memory exhaustion
- **Structured Logging** - Request/response logging with correlation IDs
- **Health Checks** - Kubernetes-compatible health endpoints
- **Pagination & Filtering** - Efficient data retrieval

## 📋 Prerequisites

- Node.js 18+ 
- npm or yarn

## 🛠️ Installation

```bash
# Clone the repository
git clone <your-repo-url>
cd webhook-receiver-service

# Install dependencies
npm install

# Create data directory for SQLite
mkdir -p data

# Copy environment file
cp .env.example .env
```

## ⚙️ Configuration

Edit the `.env` file to configure the service:

```env
# Server Configuration
PORT=3000
NODE_ENV=development

# API Security
API_KEY=your-secure-api-key-here

# Database Configuration
DATABASE_PATH=./data/webhooks.db

# Rate Limiting
THROTTLE_TTL=60000      # Time window in ms
THROTTLE_LIMIT=100      # Max requests per window

# Payload Limits
MAX_PAYLOAD_SIZE=1mb
```

## 🏃 Running the Service

```bash
# Development mode (with hot reload)
npm run start:dev

# Production build
npm run build
npm run start:prod
```

The service will start on `http://localhost:3000` (or your configured PORT).

## 📡 API Endpoints

### Receive Webhook
```bash
POST /webhooks
Content-Type: application/json

{
  "source": "stripe",
  "event": "payment.completed",
  "payload": {
    "amount": 100,
    "currency": "USD"
  }
}
```

**Response:**
```json
{
  "id": "550e8400-e29b-41d4-a716-446655440000",
  "message": "Webhook received successfully",
  "receivedAt": "2026-01-30T10:00:00.000Z"
}
```

### List Webhooks (Protected)
```bash
GET /webhooks?page=1&limit=20&source=stripe&event=payment
x-api-key: your-api-key
```

**Response:**
```json
{
  "webhooks": [...],
  "count": 100,
  "page": 1,
  "limit": 20,
  "totalPages": 5
}
```

### Get Webhook by ID (Protected)
```bash
GET /webhooks/:id
x-api-key: your-api-key
```

### Get Statistics (Protected)
```bash
GET /webhooks/stats
x-api-key: your-api-key
```

**Response:**
```json
{
  "total": 150,
  "bySource": { "stripe": 100, "github": 50 },
  "byEvent": { "payment.completed": 80, "push": 50, "payment.failed": 20 }
}
```

### Health Check
```bash
GET /health        # Basic health
GET /health/ready  # Readiness probe
GET /health/live   # Liveness probe with memory stats
```

## 🧪 Testing

```bash
# Run unit tests
npm run test

# Run tests with coverage
npm run test:cov

# Run e2e tests
npm run test:e2e
```

## 📁 Project Structure

```
src/
├── main.ts                     # Application entry point
├── app.module.ts               # Root module
├── webhooks/
│   ├── webhooks.module.ts      # Webhooks feature module
│   ├── webhooks.controller.ts  # REST endpoints
│   ├── webhooks.service.ts     # Business logic
│   ├── dto/
│   │   ├── create-webhook.dto.ts
│   │   ├── query-webhook.dto.ts
│   │   └── webhook-response.dto.ts
│   ├── entities/
│   │   └── webhook.entity.ts   # Database entity
│   └── guards/
│       └── api-key.guard.ts    # Authentication guard
├── health/
│   ├── health.module.ts
│   └── health.controller.ts    # Health check endpoints
└── common/
    ├── filters/
    │   └── http-exception.filter.ts
    ├── interceptors/
    │   └── logging.interceptor.ts
    └── middleware/
        └── request-id.middleware.ts
```

## 🔒 Security Features

| Feature | Description |
|---------|-------------|
| Input Validation | All inputs validated with class-validator |
| API Key Auth | Protected endpoints require x-api-key header |
| Rate Limiting | Configurable request throttling per endpoint |
| Payload Limits | Maximum request body size enforced |
| Helmet | Security headers (XSS, CSP, etc.) |
| Timing-Safe Comparison | Prevents timing attacks on API keys |

## 📊 Changes from Original

See [ANALYSIS.md](ANALYSIS.md) for a detailed breakdown of:
- All identified issues (14 total)
- Severity ratings (Critical/High/Medium/Low)
- Implementation details for each fix
- Design patterns applied

### Summary of Fixes

| Category | Issues Fixed |
|----------|-------------|
| 🔴 Critical | 4 (validation, ID generation, storage, authentication) |
| 🟠 High | 4 (rate limiting, payload limits, storage growth, signatures) |
| 🟡 Medium | 5 (logging, error handling, types, request tracking, health) |
| 🟢 Low | 3 (pagination, filtering, response format) |

## 🔧 Development

```bash
# Lint code
npm run lint

# Format code
npm run format

# Build for production
npm run build
```

## 📝 License

MIT
