# 🎓 UniVerse

> A comprehensive university management platform for modern educational institutions

<img src="./screenshot/home.png" width="800" alt="UniVerse Banner">

UniVerse is a full-stack university management system built with cutting-edge technologies. It provides a centralized foundation for university workflows including authentication, administration, event management, sports booking, media galleries, and student experiences.

---

## ✨ Features

- 🔐 **Secure Authentication** - JWT-based auth with OAuth integration
- 📅 **Event Management** - Create, manage, and register for university events
- ⚽ **Sports Booking** - Complete sports facility and court booking system
- 🖼️ **Media Gallery** - Rich media management and image handling
- 👥 **User Profiles** - Comprehensive student and staff profiles
- 📊 **Administration** - Full admin dashboard and controls
- 💬 **Real-time Notifications** - SignalR-powered live updates
- 🎨 **Modern UI** - Beautiful, responsive interface
- 📱 **Mobile-Friendly** - Works seamlessly on all devices

---

## 📸 Screenshots

<table>
  <tr>
    <td><strong>Home</strong></td>
    <td><strong>Login</strong></td>
    <td><strong>Events</strong></td>
  </tr>
  <tr>
    <td><img src="./screenshot/home.png" width="400" alt="Home Page"></td>
    <td><img src="./screenshot/login.png" width="250" alt="Login Page"></td>
    <td><img src="./screenshot/event.png" width="250" alt="Events Page"></td>
  </tr>
</table>

<table>
  <tr>
    <td><strong>Sports</strong></td>
    <td><strong>Gallery</strong></td>
    <td><strong>Contact</strong></td>
  </tr>
  <tr>
    <td><img src="./screenshot/sports.png" width="250" alt="Sports Page"></td>
    <td><img src="./screenshot/gallery.png" width="250" alt="Gallery Page"></td>
    <td><img src="./screenshot/contact.png" width="250" alt="Contact Page"></td>
  </tr>
</table>

<table>
  <tr>
    <td><strong>About</strong></td>
  </tr>
  <tr>
    <td><img src="./screenshot/about.png" width="250" alt="About Page"></td>
  </tr>
</table>

---

## 🛠️ Technology Stack

### Backend
- **Framework**: ASP.NET Core 8
- **ORM**: Entity Framework Core
- **Authentication**: JWT + OAuth
- **Real-time**: SignalR
- **Database**: MySQL or PostgreSQL
- **API Style**: RESTful with dependency injection

### Frontend
- **Framework**: React 18
- **Language**: TypeScript
- **Build Tool**: Vite
- **Styling**: Tailwind CSS
- **State Management**: React Hooks
- **Testing**: Playwright (E2E)

### Database
- MySQL 8.0+ or PostgreSQL 12+
- Configurable per environment
- Automatic migrations with EF Core

---

## 📁 Repository Structure

```
UniVerse/
├── backend/                 # ASP.NET Core 8 API
│   ├── Controllers/         # API endpoints
│   ├── Services/            # Business logic
│   ├── Repositories/        # Data access layer
│   ├── Models/              # Domain models
│   ├── DTOs/                # Data transfer objects
│   ├── Migrations/          # EF Core migrations
│   ├── Middleware/          # Custom middleware (Auth, Logging, etc.)
│   ├── Data/                # DbContext and configuration
│   └── Program.cs           # Application entry point
│
├── frontend/                # React + TypeScript
│   ├── src/
│   │   ├── components/      # Reusable React components
│   │   ├── pages/           # Page components
│   │   ├── services/        # API client services
│   │   └── App.tsx          # Root component
│   ├── public/              # Static assets
│   └── vite.config.ts       # Vite configuration
│
├── test/                    # Playwright E2E tests
│   ├── tests/               # Test suites
│   └── playwright.config.js # Test configuration
│
└── package.json             # Workspace scripts
```

---

## 🚀 Quick Start

### Prerequisites
- **.NET SDK** 8.0 or later
- **Node.js** 18+ and npm 9+
- **Database**: MySQL 8.0+ or PostgreSQL 12+
- **Git** for version control

### 1️⃣ Install Dependencies

```bash
# Install workspace dependencies
npm install

# Install backend packages
cd backend
dotnet restore

# Install frontend packages
cd ../frontend
npm install

# Install Playwright browsers for testing
cd ../test
npm install
npm run install:browsers
```

### 2️⃣ Configure Environment

Create `.env` file in the `backend` folder:

```bash
cp backend/.env.example backend/.env
```

**Essential Configuration:**

```env
# Database (choose ONE)
MYSQL=true
POSTGRES=false

# Database Credentials (MySQL example)
MYSQL_DB_HOST=localhost
MYSQL_DB_PORT=3306
MYSQL_DB_NAME=universe_db
MYSQL_DB_USER=root
MYSQL_DB_PASSWORD=your_password

# JWT Configuration
JWT_SECRET=your-secret-key-minimum-32-characters-long

# Cloudinary (Required)
CLOUDINARY_CLOUD_NAME=your_cloud_name
CLOUDINARY_API_KEY=your_api_key
CLOUDINARY_API_SECRET=your_api_secret

# Frontend Configuration
FRONTEND_URL=http://localhost:5173
ASPNETCORE_URLS=http://localhost:5001

# Optional: AI Features
GEMINI_API_KEY=your_gemini_api_key
```

### 3️⃣ Database Setup

```bash
cd backend

# Apply migrations
dotnet ef database update

# Or use the migration script
pwsh apply_migration.sql
```

### 4️⃣ Run the Application

**Development Mode (Backend + Frontend):**

```bash
npm run dev
```

This starts both services concurrently:
- Backend: `http://localhost:5001`
- Frontend: `http://localhost:5173`

**Individual Services:**

```bash
# Backend only
npm run dev:backend

# Frontend only
npm run dev:frontend
```

---

## 🧪 Testing

Run end-to-end tests with Playwright:

```bash
# Run all tests
npm run test:e2e

# Run tests with UI
npm run test:e2e:ui

# Run tests in headed mode (visible browser)
npm run test:e2e:headed

# Debug tests
npm run test:e2e:debug
```

---

## 📚 API Documentation

The backend exposes RESTful APIs organized by feature:

### Key Endpoints

| Module | Description |
|--------|-------------|
| `/auth` | Authentication & OAuth |
| `/events` | Event management |
| `/sports` | Sports booking system |
| `/media` | Media gallery & uploads |
| `/profile` | User profiles |
| `/admin` | Administration |
| `/notifications` | Real-time updates |

### Authentication

All endpoints (except `/auth`) require a valid JWT token:

```http
Authorization: Bearer <your_jwt_token>
```

---

## 🔧 Development Workflow

### Git Workflow

```bash
# Create feature branch
git checkout -b feature/your-feature

# Commit changes
git commit -m "Add your feature"

# Push to remote
git push origin feature/your-feature

# Create pull request on GitHub
```

### Code Standards

- **Backend**: Follow C# naming conventions and SOLID principles
- **Frontend**: Use TypeScript strict mode, functional components with hooks
- **Commits**: Use descriptive commit messages

---

## 📋 Environment Checklist

- [ ] .NET SDK 8.0+ installed
- [ ] Node.js 18+ installed
- [ ] Database (MySQL 8.0+ or PostgreSQL 12+) set up
- [ ] Database user created with appropriate permissions
- [ ] backend/.env file configured with all required values
- [ ] Cloudinary credentials obtained
- [ ] JWT_SECRET set to a strong value (min 32 chars)

---

## ⚙️ Configuration Files

### Backend Configuration
- **backend/.env** - Environment variables (create from `.env.example`)
- **backend/appsettings.json** - Application settings
- **backend/appsettings.Development.json** - Development-specific settings

### Frontend Configuration
- **frontend/vite.config.ts** - Vite build configuration
- **frontend/tailwind.config.js** - Tailwind CSS customization
- **frontend/tsconfig.json** - TypeScript configuration

### Database Migrations
Located in `backend/Migrations/`, automatically applied with `dotnet ef database update`

---

## 🐛 Troubleshooting

### Backend won't start
**Error: Cloudinary configuration missing**
- Solution: Ensure all three Cloudinary keys are set in backend/.env
  ```env
  CLOUDINARY_CLOUD_NAME=your_value
  CLOUDINARY_API_KEY=your_value
  CLOUDINARY_API_SECRET=your_value
  ```

**Error: Database provider validation error**
- Solution: Enable exactly ONE provider in backend/.env:
  ```env
  # Option 1: MySQL
  MYSQL=true
  POSTGRES=false
  
  # Option 2: PostgreSQL
  MYSQL=false
  POSTGRES=true
  ```

### Frontend won't connect to backend
**Error: CORS errors or API connection refused**
- Solution: Verify backend is running and .env has correct FRONTEND_URL:
  ```bash
  # Check backend
  curl http://localhost:5001/swagger
  
  # Update .env
  FRONTEND_URL=http://localhost:5173
  ASPNETCORE_URLS=http://localhost:5001
  ```

### Port already in use
- Solution: Change ports in configurations:
  - Frontend: Edit `frontend/vite.config.ts`
  - Backend: Set `ASPNETCORE_URLS=http://localhost:PORT` in .env

### Database migrations fail
- Solution: Ensure database exists and user has permissions:
  ```bash
  cd backend
  dotnet ef database update --verbose
  ```

---

## 📝 Operational Notes

- **Swagger UI** enabled in Development: http://localhost:5001/swagger
- **SignalR** for real-time notifications on connected endpoints
- **JWT** tokens expire after configured duration
- **Rate Limiting** applied to API endpoints
- **Error Handling** middleware logs all exceptions
- **Request Logging** tracks all API calls in development

---

## 🤝 Contributing

1. Create a feature branch: `git checkout -b feature/your-feature`
2. Commit changes with clear messages
3. Push to remote: `git push origin feature/your-feature`
4. Open a Pull Request with description

### Commit Message Format
```
[Feature/Fix/Docs] Brief description

Optional detailed explanation
```

---

## 📄 License

This project is licensed under the MIT License - see LICENSE file for details.

---

## 📞 Support & Contact

For issues, questions, or suggestions:
- Open an issue on GitHub
- Check existing issues for solutions
- Contact: support@universe.edu

---

## 🎉 Get Started!

Ready to run UniVerse? Follow the [Quick Start](#-quick-start) section above and you'll be up and running in minutes!

```bash
npm install && npm run dev
```

Happy coding! 🚀
