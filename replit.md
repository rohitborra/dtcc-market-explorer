# DTCC Market Explorer

## Overview

DTCC Market Explorer is a web application that enables users to request comprehensive market intelligence reports for global financial markets. The application provides a form-based interface where users can select target countries/regions and DTCC service lines of interest, then request detailed market reports. The system integrates with n8n webhooks to process report requests and deliver market analysis covering clearing houses, regulatory frameworks, and financial infrastructure.

## Recent Updates (October 2025)

### Database & Persistence ✅
- Added PostgreSQL database for storing submission history
- Implemented submission tracking with status updates (pending, processing, completed, failed)
- Storing webhook responses and report URLs for completed submissions
- Tracking response times for performance monitoring
- Retry count tracking for manual retry attempts

### New Features ✅
- **Submission History**: Users can view their previous report requests filtered by email
- **Status Tracking**: Real-time status updates for each submission (pending → processing → completed/failed)
- **Report Downloads**: Direct download links for completed reports (when webhook provides URL)
- **Retry Mechanism**: 
  - Automatic retry with exponential backoff (3 attempts with 1s, 2s, 4s delays)
  - Manual retry button for failed submissions
  - Proper retry count tracking (manual retries only, automatic retries are transparent)
- **Admin Dashboard**: 
  - System metrics (total submissions, success rate, failed count, avg response time)
  - Recent submissions table with country, services, status, response time
  - Real-time monitoring of webhook performance
- **Response Time Tracking**: Performance metrics stored for each webhook call

### Technical Implementation
- Drizzle ORM with PostgreSQL for data persistence
- Automatic retry with exponential backoff for transient webhook failures
- Retry bookkeeping ensures manual retry counts are accurate and persistent
- Frontend uses React Query for data fetching with proper query parameter handling
- Status badges with color coding (Pending: grey, Processing: blue, Completed: green, Failed: red)
- **Cookie-based webhook authentication**: Configurable N8N_WEBHOOK_COOKIE secret for OAuth-protected n8n instances
  - Cookie takes priority over Basic Auth when both are configured
  - Easily updatable through Replit Secrets for session refresh

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend Architecture

**React SPA with TypeScript**: The application uses a modern React single-page application architecture with TypeScript for type safety. The frontend is built with Vite as the build tool and bundler.

**Component Strategy**: The UI leverages shadcn/ui components (Radix UI primitives) for a consistent, accessible component library. Components follow the "new-york" style variant with a professional, enterprise-focused design system inspired by Fluent Design and Material Design principles.

**State Management**: Form state is managed using React Hook Form with Zod schema validation. Server state management uses TanStack Query (React Query) for data fetching, caching, and synchronization.

**Routing**: Client-side routing is handled by Wouter, a lightweight routing solution. The application currently has a single main route (home page) with a 404 fallback.

**Styling Approach**: Tailwind CSS provides utility-first styling with a custom design system defined in CSS variables. The application supports light and dark themes with DTCC corporate branding (deep blue primary color, professional typography using Inter font).

### Backend Architecture

**Express.js Server**: The backend uses Express.js with TypeScript, running in ESM module mode. The server handles API routes and serves the Vite-built frontend in production.

**API Design**: RESTful API endpoint (`POST /api/market-report`) validates incoming requests using Zod schemas and forwards them to external webhook services. The server implements request/response logging middleware for debugging and monitoring.

**Development vs Production**: In development, the server integrates Vite's middleware for HMR (Hot Module Reload). In production, it serves static assets from the dist/public directory.

**Error Handling**: Centralized error handling middleware catches and formats errors with appropriate HTTP status codes.

### Data Storage Solutions

**In-Memory Storage**: Currently implements a simple in-memory storage abstraction (`MemStorage`) for user data using Maps. This is designed to be easily swapped with a persistent database solution.

**Database Ready**: The project includes Drizzle ORM configuration pointing to PostgreSQL via the `DATABASE_URL` environment variable. Schema definitions are located in `shared/schema.ts`, and the application is structured to support database integration when needed.

**Session Management**: Infrastructure exists for PostgreSQL-backed sessions via `connect-pg-simple`, though the current implementation uses memory storage.

### External Dependencies

**n8n Webhook Integration**: The core functionality depends on an external n8n workflow automation platform. Market report requests are forwarded to a webhook endpoint (configured via `N8N_WEBHOOK_REPLACED_URL` environment variable) which handles the business logic for generating and delivering reports.

**Neon Database**: The project is configured to use Neon serverless PostgreSQL (`@neondatabase/serverless`) as the database provider, though the database is not yet actively used in the current implementation.

**Third-Party UI Libraries**: 
- Radix UI primitives for accessible, unstyled component foundations
- Lucide React for iconography
- Embla Carousel for carousel functionality
- CMDK for command palette patterns

**Form & Validation Stack**:
- React Hook Form for performant form state management
- Zod for runtime schema validation
- @hookform/resolvers for integrating Zod with React Hook Form

**Build & Development Tools**:
- Vite for fast development and optimized production builds
- esbuild for server-side bundling
- tsx for TypeScript execution in development
- Replit-specific plugins for development banner and error overlay