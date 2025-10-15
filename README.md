# DTCC Market Explorer - Architecture Diagram

## System Overview

The DTCC Market Explorer is a full-stack web application that collects market intelligence requests and orchestrates report generation through N8N workflows, AI agents, and automated email delivery.

---

## Architecture Diagram

```mermaid
graph TB
    subgraph "Client Layer"
        A[Web Browser]
    end
    
    subgraph "DTCC Market Explorer Application"
        B[React Frontend<br/>Port 5000]
        C[Express Backend API<br/>POST /api/market-report]
        D[(PostgreSQL Database<br/>Submission History)]
    end
    
    subgraph "N8N Workflow Orchestration"
        E[Webhook Node<br/>https://n8n.aix.devx.systems/webhook/dtcc-analysis]
        F[Data Transformation Node<br/>Format & Validate]
        G[AI Agent Node<br/>Market Intelligence Orchestrator]
        H[Gmail Node<br/>Email Report Delivery]
    end
    
    subgraph "External Services"
        I[OpenAI Azure API<br/>GPT-4 Model]
        J[Email Recipient<br/>User Gmail Inbox]
    end
    
    A -->|User submits form<br/>{country, services, email}| B
    B -->|API Request| C
    C -->|Store submission<br/>status: pending| D
    C -->|HTTP POST<br/>Cookie Auth| E
    E -->|Webhook payload<br/>{country, services[], email}| F
    F -->|Transformed data| G
    G -->|AI prompts for<br/>market analysis| I
    I -->|Market intelligence<br/>report content| G
    G -->|Formatted report<br/>PDF/Document| H
    H -->|Email with<br/>report attachment| J
    C -->|Update status<br/>processing → completed| D
    D -->|Query history| B
    B -->|Display submissions<br/>& download reports| A
    
    style A fill:#e1f5ff
    style B fill:#bbdefb
    style C fill:#90caf9
    style D fill:#64b5f6
    style E fill:#fff9c4
    style F fill:#fff59d
    style G fill:#ffeb3b
    style H fill:#fdd835
    style I fill:#ffcdd2
    style J fill:#ef9a9a
```

---

## Data Flow

### 1. **User Request Initiation**
```
User Form Input:
├── Country/Region: "Singapore"
├── DTCC Services: ["Clearing", "Settlement", "Repository"]
└── Email: "analyst@company.com"
```

### 2. **Frontend to Backend**
```javascript
POST /api/market-report
Headers: {
  "Content-Type": "application/json"
}
Body: {
  "country": "Singapore",
  "services": ["Clearing", "Settlement", "Repository"],
  "email": "analyst@company.com"
}
```

### 3. **Database Persistence**
```sql
INSERT INTO submissions (
  country, 
  services, 
  email, 
  status,
  submitted_at
) VALUES (
  'Singapore',
  ARRAY['Clearing', 'Settlement', 'Repository'],
  'analyst@company.com',
  'pending',
  NOW()
);
```

### 4. **N8N Webhook Invocation**
```
Endpoint: https://n8n.aix.devx.systems/webhook/dtcc-analysis
Method: POST
Authentication: Cookie-based (N8N_WEBHOOK_COOKIE)
Payload: {
  "country": "Singapore",
  "services": ["Clearing", "Settlement", "Repository"],
  "email": "analyst@company.com"
}
```

### 5. **N8N Workflow Processing**

#### Step 1: Webhook Reception
- Receives the POST request
- Validates payload structure
- Extracts country, services array, and email

#### Step 2: Data Transformation
- Formats country name for API queries
- Expands service abbreviations to full names
- Prepares context for AI agent
- Validates email format

#### Step 3: AI Agent Orchestration
```
AI Agent Tasks:
├── Query financial regulatory databases
├── Research clearing houses in target country
├── Analyze settlement infrastructure
├── Review repository requirements
├── Compile competitive landscape
└── Generate comprehensive market report
```

#### Step 4: OpenAI Azure Integration
```
OpenAI Request:
├── Model: GPT-4
├── System Prompt: "You are a DTCC market intelligence analyst..."
├── User Prompt: "Analyze the {country} market for {services}..."
└── Response: Detailed market intelligence report
```

#### Step 5: Report Generation
- Formats AI response into structured document
- Creates PDF attachment (optional)
- Prepares email template with findings

#### Step 6: Gmail Delivery
```
Email Structure:
├── To: analyst@company.com
├── From: dtcc-reports@company.com
├── Subject: "DTCC Market Report: Singapore - Clearing, Settlement, Repository"
├── Body: HTML formatted report
└── Attachments: market_report_singapore.pdf
```

### 6. **Status Update**
```sql
UPDATE submissions
SET 
  status = 'completed',
  completed_at = NOW(),
  response_time = (NOW() - submitted_at)
WHERE id = {submission_id};
```

---

## Component Details

### Frontend (React + TypeScript)
- **Framework**: React 18 with Vite
- **UI Library**: Shadcn/ui (Radix UI primitives)
- **Styling**: Tailwind CSS
- **State Management**: TanStack Query (React Query)
- **Routing**: Wouter
- **Features**:
  - Market report request form
  - Submission history with status tracking
  - Admin dashboard with metrics
  - Dark/light theme support

### Backend (Express + TypeScript)
- **Framework**: Express.js
- **Database ORM**: Drizzle ORM
- **Validation**: Zod schemas
- **Authentication**: N8N webhook cookie-based auth
- **Features**:
  - REST API endpoints
  - Database CRUD operations
  - Webhook integration with retry logic
  - Request/response logging

### Database (PostgreSQL via Neon)
```sql
Table: submissions
├── id (serial PRIMARY KEY)
├── country (varchar)
├── services (text[])
├── email (varchar)
├── status (varchar) -- 'pending', 'processing', 'completed', 'failed'
├── submitted_at (timestamp)
├── completed_at (timestamp)
├── response_time (integer) -- milliseconds
├── retry_count (integer)
├── webhook_response (jsonb)
└── report_url (varchar)
```

### N8N Workflow
- **Trigger**: Webhook (HTTP POST)
- **Authentication**: Cookie-based
- **Nodes**:
  1. Webhook Trigger Node
  2. Data Transformation Node (JavaScript/Function)
  3. AI Agent Node (Custom or HTTP Request)
  4. OpenAI Azure Node (HTTP Request)
  5. Report Formatting Node (Function)
  6. Gmail Send Node
- **Error Handling**: Retry logic with exponential backoff

### External Integrations
- **OpenAI Azure**: GPT-4 API for market intelligence synthesis
- **Gmail API**: Automated email delivery
- **Neon PostgreSQL**: Serverless database hosting

---

## Security & Authentication

### Application Layer
- **Session Management**: Express sessions with PostgreSQL store
- **Environment Variables**: Secure secret management via Replit
- **HTTPS**: All external communication encrypted

### N8N Webhook
- **Cookie Authentication**: `N8N_WEBHOOK_COOKIE` header
- **Fallback**: Basic Auth (username/password) if cookie fails
- **Validation**: Request payload schema validation

### Database
- **Connection**: SSL/TLS encrypted
- **Credentials**: Environment variable based (`DATABASE_URL`)
- **Access Control**: Limited to application backend only

---

## Error Handling & Retry Logic

### Backend Retry Strategy
```javascript
Automatic Retry:
├── Attempt 1: Immediate
├── Attempt 2: +1 second delay
├── Attempt 3: +2 seconds delay
└── Attempt 4: +4 seconds delay (exponential backoff)

Manual Retry:
└── User-initiated from submission history
```

### Status Tracking
- **pending**: Initial submission state
- **processing**: Webhook accepted, N8N workflow running
- **completed**: Report generated and emailed
- **failed**: Webhook error or workflow failure

---

## Deployment

### Production Environment
- **Platform**: Replit Deployments
- **Domain**: `*.replit.app` or custom domain
- **Database**: Neon PostgreSQL (production instance)
- **Secrets**: Managed via Replit environment variables

### Environment Variables
```bash
# Database
DATABASE_URL=postgresql://...
PGHOST=...
PGPORT=5432
PGUSER=...
PGPASSWORD=...
PGDATABASE=...

# N8N Webhook
N8N_WEBHOOK_REPLACED_URL=https://n8n.aix.devx.systems/webhook/dtcc-analysis
N8N_WEBHOOK_COOKIE=...
N8N_WEBHOOK_USERNAME=...
N8N_WEBHOOK_PASSWORD=...

# Session
SESSION_SECRET=...
```

---

## Performance Metrics

### Response Times
- **Frontend Load**: < 2 seconds
- **API Response**: < 500ms (database query)
- **Webhook Call**: 1-5 seconds (N8N processing)
- **Report Generation**: 10-60 seconds (AI processing)
- **Total End-to-End**: 15-90 seconds

### Database Tracking
- Average response time per submission
- Success rate percentage
- Failed submission count
- Retry statistics

---

## Future Enhancements

1. **Real-time Status Updates**: WebSocket integration for live progress
2. **Report Caching**: Store generated reports for instant re-download
3. **Batch Requests**: Support multiple country/service combinations
4. **Advanced Analytics**: Trend analysis and historical comparisons
5. **API Integration**: Direct DTCC data source connections
6. **Multi-language Support**: Internationalization for global users
