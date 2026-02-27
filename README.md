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

#### 2. Database Setup
Create a MySQL database and user:
```sql
CREATE DATABASE universe_db;
CREATE USER 'universe_user'@'localhost' IDENTIFIED BY 'universe_password';
GRANT ALL PRIVILEGES ON universe_db.* TO 'universe_user'@'localhost';
FLUSH PRIVILEGES;
```

#### 3. Backend Setup
```bash
cd backend

# Create appsettings.Development.json with your configuration
# (see Environment Variables section below)

# Restore dependencies
dotnet restore

# Run database migrations
dotnet ef database update

# Start the backend server (runs on http://localhost:5000)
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

#### 5. Access the Application
- **Landing Page**: http://localhost:5173
- **Login**: http://localhost:5173/login
- **API**: http://localhost:5000/api

---

### Option 2: Docker Setup (Recommended)

#### 1. Create Environment File
Create a `.env` file in the project root:
```env
# Database
MYSQL_ROOT_PASSWORD=root_password
MYSQL_DATABASE=universe_db
MYSQL_USER=universe_user
MYSQL_PASSWORD=universe_password

# Backend
ASPNETCORE_ENVIRONMENT=Production
JWT_SECRET=your-super-secret-jwt-key-change-this-in-production
JWT_EXPIRY_MINUTES=60
JWT_REFRESH_TOKEN_EXPIRY_DAYS=7
JWT_ISSUER=UniVerseAPI
JWT_AUDIENCE=UniVerseClient

# Email (Optional - for password reset)
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USERNAME=your-email@gmail.com
SMTP_PASSWORD=your-app-password
SMTP_FROM_EMAIL=noreply@universe.com
SMTP_FROM_NAME=UniVerse System

# URLs
APP_BASE_URL=http://localhost
FRONTEND_URL=http://localhost
```

#### 2. Build and Run
```bash
# Build and start all services
docker-compose up -d

# View logs
docker-compose logs -f

# Stop services
docker-compose down
```

#### 3. Access the Application
- **Frontend**: http://localhost
- **API**: http://localhost:5000/api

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
```

**Database connection failed**
- Verify MySQL is running
- Check connection string in appsettings.json
- Ensure database and user exist

**CORS errors**
- Backend allows localhost:5173 by default
- Check CORS configuration in Program.cs

---

## License
MIT License
