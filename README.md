# UniVerse - Integrated University Management System

## Overview
A comprehensive university management platform built with .NET 8 and React TypeScript, featuring a modern landing page, authentication system, and admin dashboard.

## Features
- **Landing Pages**: Home, Sports, Gallery, Events, About, Contact
- **Authentication**: Login with JWT, password reset, first-login password change
- **Admin Dashboard**: User management, analytics, role-based access
- **Student Management**: Registration, profiles, attendance
- **Faculty Management**: Course assignments, schedules
- **Course & Department Management**
- **Attendance Tracking & Grade Management**
- **Library & Fee Management**

## Tech Stack
- **Backend**: .NET 8, Entity Framework Core, MySQL, JWT Authentication
- **Frontend**: React 18, TypeScript, Vite, Tailwind CSS, shadcn/ui, Framer Motion
- **Database**: MySQL 8.0
- **Containerization**: Docker & Docker Compose

## Project Structure
```
├── backend/                 # .NET 8 API
│   ├── Controllers/         # API endpoints
│   ├── Data/               # Database context
│   ├── DTOs/               # Data transfer objects
│   ├── Helpers/            # JWT helper, utilities
│   ├── Middleware/         # Error handling, JWT, logging
│   ├── Migrations/         # EF Core migrations
│   ├── Models/             # Entity models
│   ├── Repositories/       # Data access layer
│   └── Services/           # Business logic
├── frontend/               # React TypeScript app
│   ├── public/images/      # Static images
│   └── src/
│       ├── components/     # UI components
│       │   ├── admin/      # Admin dashboard components
│       │   ├── landing/    # Landing page components
│       │   └── ui/         # shadcn/ui components
│       ├── context/        # React context (Auth)
│       ├── hooks/          # Custom hooks
│       ├── lib/            # Utilities
│       ├── pages/          # Page components
│       ├── services/       # API services
│       ├── styles/         # CSS styles
│       └── types/          # TypeScript types
└── docker-compose.yml      # Docker orchestration
```

---

## Getting Started

### Prerequisites
- **Node.js** 18+ and npm
- **.NET 8 SDK**
- **MySQL 8.0** (or Docker)

---

### Option 1: Local Development Setup

#### 1. Clone the Repository
```bash
git clone <repository-url>
cd kajan
```

#### 1.5. Install JavaScript Dependencies
```bash
# Installs the root dev tools plus frontend dependencies
npm install
```

#### 2. Database Setup
Create a MySQL database and user:
```sql
CREATE DATABASE universe_db;
CREATE USER 'universe_user'@'localhost' IDENTIFIED BY 'universe_password';
GRANT ALL PRIVILEGES ON universe_db.* TO 'universe_user'@'localhost';
FLUSH PRIVILEGES;
```

#### 2.5. Import Existing `dump.sql` into PostgreSQL
If your data file is `dump.sql` from MySQL, import it into PostgreSQL with:

```powershell
# Start Docker Desktop first, then run from repository root
powershell -ExecutionPolicy Bypass -File .\scripts\import-dump-to-postgres.ps1 -DumpPath .\dump.sql -PostgresHost localhost -PostgresPort 5432 -PostgresDb universe_db -PostgresUser postgres -PostgresPassword <your_postgres_password> -MySqlRootPassword root -Cleanup
```

Notes:
- `dump.sql` in this repository is MySQL format and cannot be imported directly with `psql`.
- The script creates a temporary MySQL container, loads the dump, and migrates the data to PostgreSQL using `pgloader`.
- Your backend already supports PostgreSQL via `MYSQL=false` and `POSTGRES=true` in `backend/.env`.

#### 3. Backend Setup
```bash
cd backend

# Create appsettings.Development.json with your configuration
# (see Environment Variables section below)

# Restore dependencies
dotnet restore

# Run database migrations
dotnet ef database update

# Start the backend server (runs on http://localhost:5001)
dotnet run
```

#### 4. Frontend Setup
```bash
cd frontend

# Install dependencies
npm install

# Start development server (runs on http://localhost:5173)
npm run dev
```

#### 4.5. Run Frontend and Backend Together
From the repository root, you can start both development servers in one terminal:

```bash
npm run dev
```

- **Frontend**: http://localhost:5173
- **Backend API**: http://localhost:5001/api

#### 5. Access the Application
- **Landing Page**: http://localhost:5173
- **Login**: http://localhost:5173/login
- **API**: http://localhost:5001/api

---

### Option 2: Docker Setup (Recommended)

Docker provides the easiest way to run the entire application stack with a single command.

#### Prerequisites
- **Docker Desktop** installed and running
- **Docker Compose** (included with Docker Desktop)

#### Step 1: Create Environment File

Copy the example environment file and customize it:

```bash
# Copy the example file
cp .env.example .env

# Edit the .env file with your settings
```

Or create a `.env` file manually in the project root:

```env
# ===========================================
# DATABASE CONFIGURATION
# ===========================================
MYSQL_ROOT_PASSWORD=root_password_change_me
MYSQL_DATABASE=universe_db
MYSQL_USER=universe_user
MYSQL_PASSWORD=universe_password_change_me

# ===========================================
# BACKEND CONFIGURATION
# ===========================================
ASPNETCORE_ENVIRONMENT=Production

# JWT Configuration (IMPORTANT: Change in production!)
JWT_SECRET=your-super-secret-jwt-key-minimum-32-characters
JWT_EXPIRY_MINUTES=60
JWT_REFRESH_TOKEN_EXPIRY_DAYS=7
JWT_ISSUER=UniVerseAPI
JWT_AUDIENCE=UniVerseClient

# ===========================================
# EMAIL CONFIGURATION (Optional)
# ===========================================
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USERNAME=your-email@gmail.com
SMTP_PASSWORD=your-app-password
SMTP_FROM_EMAIL=noreply@universe.com
SMTP_FROM_NAME=UniVerse System

# ===========================================
# GEMINI AI (Optional)
# ===========================================
# Used for AI study room template generation
GEMINI_API_KEY=your-gemini-api-key

# ===========================================
# APPLICATION URLs
# ===========================================
APP_BASE_URL=http://localhost
FRONTEND_URL=http://localhost
ADMIN_EMAIL=admin@university.edu
```

#### Step 2: Build and Start All Services

```bash
# Build images and start all containers in detached mode
docker-compose up -d --build

# First time setup may take 2-5 minutes
```

#### Step 3: Verify Services are Running

```bash
# Check container status
docker-compose ps

# Expected output:
# NAME                 STATUS              PORTS
# universe-mysql       Up (healthy)        0.0.0.0:3306->3306/tcp
# universe-backend     Up (healthy)        0.0.0.0:5000->5000/tcp
# universe-frontend    Up (healthy)        0.0.0.0:80->80/tcp
```

#### Step 4: Access the Application

| Service | URL | Description |
|---------|-----|-------------|
| **Frontend** | http://localhost | Landing page & application |
| **Login** | http://localhost/login | User authentication |
| **API** | http://localhost:5000/api | Backend REST API |
| **API Health** | http://localhost:5000/api/health | Health check endpoint |

---

### Docker Commands Reference

```bash
# Start all services
docker-compose up -d

# Start with rebuild
docker-compose up -d --build

# View real-time logs (all services)
docker-compose logs -f

# View logs for specific service
docker-compose logs -f backend
docker-compose logs -f frontend
docker-compose logs -f mysql

# Stop all services
docker-compose down

# Stop and remove volumes (WARNING: deletes database data)
docker-compose down -v

# Restart a specific service
docker-compose restart backend

# Execute command in container
docker-compose exec backend bash
docker-compose exec mysql mysql -u universe_user -p

# Check container resource usage
docker stats
```

---

### Docker Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                    Docker Network                            │
│                  (universe-network)                          │
│                                                              │
│  ┌─────────────┐    ┌─────────────┐    ┌─────────────┐     │
│  │   Frontend  │    │   Backend   │    │    MySQL    │     │
│  │   (nginx)   │───▶│  (.NET 8)   │───▶│    (8.0)    │     │
│  │   Port 80   │    │  Port 5000  │    │  Port 3306  │     │
│  └─────────────┘    └─────────────┘    └─────────────┘     │
│         │                                      │            │
│         └──────── /api proxy ─────────────────▶            │
│                                                              │
└─────────────────────────────────────────────────────────────┘
                          │
                          ▼
              ┌─────────────────────┐
              │   mysql_data        │
              │   (persistent vol)  │
              └─────────────────────┘
```

---

### Database Management with Docker

#### Connect to MySQL

```bash
# Using docker-compose exec
docker-compose exec mysql mysql -u universe_user -p universe_db

# Or connect from host (requires MySQL client)
mysql -h 127.0.0.1 -P 3306 -u universe_user -p universe_db
```

#### Backup Database

```bash
# Create backup
docker-compose exec mysql mysqldump -u root -p universe_db > backup.sql

# Restore backup
docker-compose exec -T mysql mysql -u root -p universe_db < backup.sql
```

#### Run Migrations

```bash
# Migrations run automatically on startup
# To manually run migrations:
docker-compose exec backend dotnet ef database update
```

---

### Production Deployment with Docker

For production deployment, make these changes:

1. **Update `.env`** with secure values:
   ```env
   MYSQL_ROOT_PASSWORD=<strong-random-password>
   MYSQL_PASSWORD=<strong-random-password>
   JWT_SECRET=<64-character-random-string>
   ```

2. **Use HTTPS** - Update nginx.conf for SSL or use a reverse proxy

3. **Update URLs**:
   ```env
   APP_BASE_URL=https://yourdomain.com
   FRONTEND_URL=https://yourdomain.com
   ```

4. **Build for production**:
   ```bash
   docker-compose -f docker-compose.yml up -d --build
   ```

---

## Environment Variables

### Backend Configuration

| Variable | Description | Default |
|----------|-------------|---------|
| `DB_CONNECTION_STRING` | MySQL connection string | Required |
| `JWT_SECRET` | Secret key for JWT signing | Required |
| `JWT_EXPIRY_MINUTES` | Access token expiry | 60 |
| `JWT_REFRESH_TOKEN_EXPIRY_DAYS` | Refresh token expiry | 7 |
| `JWT_ISSUER` | JWT issuer | UniVerseAPI |
| `JWT_AUDIENCE` | JWT audience | UniVerseClient |
| `SMTP_HOST` | SMTP server host | smtp.gmail.com |
| `SMTP_PORT` | SMTP server port | 587 |
| `SMTP_USERNAME` | SMTP username | - |
| `SMTP_PASSWORD` | SMTP password | - |
| `ADMIN_EMAIL` | Default admin email | admin@university.edu |

---

## Default Credentials

After initial setup, use these credentials to log in:

| Role | Email | Password |
|------|-------|----------|
| Super Admin | admin@university.edu | (set during seeding) |

> **Note**: Check the database seeder or import users via CSV.

---

## Available Scripts

### Backend
```bash
dotnet restore          # Restore packages
dotnet build            # Build the project
dotnet run              # Run the server
dotnet ef database update  # Apply migrations
dotnet test             # Run tests
```

### Frontend
```bash
npm install             # Install dependencies
npm run dev             # Start dev server
npm run build           # Production build
npm run preview         # Preview production build
npm run type-check      # TypeScript type checking
npm run lint            # Run ESLint
```

### Root Workspace
```bash
npm install             # Install root + frontend dependencies
npm run dev             # Run frontend and backend together
```

---

## API Endpoints

### Authentication
- `POST /api/auth/login` - User login
- `POST /api/auth/refresh-token` - Refresh access token
- `POST /api/auth/forgot-password` - Request password reset
- `POST /api/auth/change-password` - Change password

### Admin
- `GET /api/admin/users` - List all users
- `POST /api/admin/users` - Create user
- `PUT /api/admin/users/{id}` - Update user
- `DELETE /api/admin/users/{id}` - Delete user
- `POST /api/admin/import-students` - Import students from CSV

---

## Troubleshooting

### Common Issues

**Port already in use**
```bash
# Find and kill process on port 5173 (Windows)
netstat -ano | findstr :5173
taskkill /PID <PID> /F

# For Docker port conflicts
docker-compose down
# Then edit docker-compose.yml to use different ports
```

**Database connection failed**
- Verify MySQL is running
- Check connection string in appsettings.json
- Ensure database and user exist

**CORS errors**
- Backend allows localhost:5173 by default
- Check CORS configuration in Program.cs

### Docker-Specific Issues

**Container fails to start**
```bash
# Check logs for error details
docker-compose logs backend
docker-compose logs mysql

# Rebuild containers
docker-compose down
docker-compose up -d --build
```

**MySQL container unhealthy**
```bash
# Wait for MySQL to fully initialize (first run takes longer)
docker-compose logs -f mysql

# If still failing, check volume permissions
docker-compose down -v
docker-compose up -d
```

**Backend can't connect to MySQL**
```bash
# Ensure MySQL is healthy before backend starts
docker-compose ps

# Check environment variables
docker-compose exec backend env | grep DB_CONNECTION
```

**Frontend shows blank page**
```bash
# Check nginx logs
docker-compose logs frontend

# Verify build completed
docker-compose exec frontend ls /usr/share/nginx/html
```

**Changes not reflecting**
```bash
# Rebuild specific service
docker-compose up -d --build frontend
docker-compose up -d --build backend
```

---

## License
MIT License
