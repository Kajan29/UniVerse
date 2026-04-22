# UniVerse

UniVerse is an integrated university management platform built with a .NET 8 Web API backend and a React + TypeScript frontend.

## Table of Contents
- Overview
- Technology Stack
- Repository Layout
- Prerequisites
- Local Setup
- Running the Application
- Environment Configuration
- Script Reference
- API Conventions
- Troubleshooting
- Operational Notes

## Overview
The platform provides a centralized foundation for university workflows such as authentication, administration, event and sports modules, media handling, and student-facing experiences.

## Technology Stack
- Backend: ASP.NET Core 8, Entity Framework Core, JWT Authentication, SignalR
- Frontend: React 18, TypeScript, Vite, Tailwind CSS
- Data Layer: MySQL or PostgreSQL (selected through backend environment flags)

## Repository Layout
```text
.
|- backend/      ASP.NET Core API (controllers, services, repositories, EF migrations)
|- frontend/     React + TypeScript client (Vite)
|- test/         Playwright end-to-end tests
|- package.json  Workspace scripts for coordinated development
```

## Prerequisites
- .NET SDK 8.0 or later
- Node.js 18 or later
- npm 9 or later
- A running MySQL or PostgreSQL database instance

## Local Setup

### 1. Install dependencies
From the repository root:

```bash
npm install
```

Backend dependencies:

```bash
cd backend
dotnet restore
```

Frontend dependencies:

```bash
cd ../frontend
npm install
```

Playwright test dependencies:

```bash
cd ../test
npm install
npm run install:browsers
```

### 2. Configure backend environment
Create the backend environment file from the template:

```powershell
Copy-Item backend/.env.example backend/.env
```

Update at least the following values in backend/.env:
- Database provider flags (exactly one enabled)
  - MYSQL=true and POSTGRES=false, or
  - MYSQL=false and POSTGRES=true
- Provider-specific database credentials
  - MYSQL_DB_HOST, MYSQL_DB_PORT, MYSQL_DB_NAME, MYSQL_DB_USER, MYSQL_DB_PASSWORD
  - or POSTGRES_DB_HOST, POSTGRES_DB_PORT, POSTGRES_DB_NAME, POSTGRES_DB_USER, POSTGRES_DB_PASSWORD
- JWT configuration
  - JWT_SECRET (must be strong and at least 32 characters)
- Cloudinary configuration (required at startup)
  - CLOUDINARY_CLOUD_NAME
  - CLOUDINARY_API_KEY
  - CLOUDINARY_API_SECRET

Recommended local values:
- FRONTEND_URL=http://localhost:5173
- ASPNETCORE_URLS=http://localhost:5001

Optional integrations:
- SMTP settings for email workflows
- GEMINI_API_KEY for AI-enabled features

### 3. Apply database migrations
From the repository root:

```bash
dotnet ef database update --project backend/UniVerse.Api.csproj
```

If dotnet-ef is not installed:

```bash
dotnet tool install --global dotnet-ef
```

## Running the Application

### Run full stack (recommended)
From the repository root:

```bash
npm run dev
```

This starts:
- Backend API via dotnet run
- Frontend Vite development server

### Run services independently
From the repository root:

```bash
npm run dev:backend
npm run dev:frontend
```

### Default local endpoints
- Frontend: http://localhost:5173
- Backend API: http://localhost:5001
- Swagger (development): http://localhost:5001/swagger

## Environment Configuration
The backend reads configuration in an environment-first order and falls back to appsettings where applicable.

Primary runtime configuration source:
- backend/.env

Template source:
- backend/.env.example

Supporting fallback files:
- backend/appsettings.json
- backend/appsettings.Development.json

## Script Reference

### Workspace scripts (root package.json)
- npm run dev: start backend and frontend concurrently
- npm run dev:backend: start backend only
- npm run dev:frontend: start frontend only
- npm run test:e2e: run Playwright tests
- npm run test:e2e:ui: run Playwright in UI mode
- npm run test:e2e:headed: run Playwright in headed mode
- npm run test:e2e:debug: run Playwright in debug mode

### Frontend scripts (frontend/package.json)
- npm run dev: start Vite development server
- npm run build: run TypeScript compile and production build
- npm run preview: preview production output
- npm run type-check: run TypeScript type checking only

### Test scripts (test/package.json)
- npm run test: run all e2e tests
- npm run test:ui: open Playwright UI mode
- npm run test:headed: run tests in headed browsers
- npm run test:debug: run tests in debug mode
- npm run report: open HTML report

## API Conventions
Common controller route patterns include:
- api/auth
- api/admin
- api/team-management/*
- api/media/gallery

## Troubleshooting

### Startup fails with Cloudinary configuration error
Cloudinary keys are mandatory in backend/.env. Ensure all three values are present.

### Database provider validation error
Enable exactly one provider in backend/.env:
- MYSQL=true and POSTGRES=false
- MYSQL=false and POSTGRES=true

### CORS errors from frontend
Set FRONTEND_URL=http://localhost:5173 in backend/.env and restart the backend.

### Port conflicts
Adjust:
- Frontend port in Vite configuration
- Backend binding via ASPNETCORE_URLS

## Operational Notes
- Swagger is enabled in Development environment.
- The current repository does not include Docker Compose orchestration.
