# 🚀 Enterprise Project Management System

A modern, full-stack project management platform with AI-powered features, built with the MERN stack and TypeScript. This enterprise-grade application enables teams to collaborate effectively with role-based access control, real-time task management, and intelligent automation.

---

## 📋 Table of Contents

- [Overview](#overview)
- [Key Features](#key-features)
- [Tech Stack](#tech-stack)
- [Architecture](#architecture)
- [Getting Started](#getting-started)
- [Project Structure](#project-structure)
- [Features in Detail](#features-in-detail)
- [API Documentation](#api-documentation)
- [Deployment](#deployment)
- [Screenshots](#screenshots)
- [Future Enhancements](#future-enhancements)
- [Author](#author)

---

## 🎯 Overview

This project is a comprehensive **Project & Task Management System** designed for modern teams. It combines powerful project management capabilities with AI-driven insights, providing organizations with the tools they need to plan, track, and deliver projects efficiently.

**Highlights:**
- 🤖 **AI Integration**: Google Gemini AI for task summarization and intelligent Q&A
- 👥 **Multi-tenant Architecture**: Support for multiple organizations with isolated data
- 🔐 **Enterprise Security**: Google OAuth 2.0 + JWT authentication
- 🎨 **Modern UI/UX**: Notion-inspired interface with dark/light themes
- 📊 **Multiple Views**: Kanban board, list, and table views for task management
- 🎭 **Role-Based Access Control**: 7 distinct roles with granular permissions

---

## ✨ Key Features

### 🏢 Organization Management
- Create and manage multiple organizations
- Invite team members with custom roles
- Organization-level settings and customization
- Member management with role-based permissions

### 📁 Project Management
- Create unlimited projects within organizations
- Customizable project columns (To Do, In Progress, Done, etc.)
- Project-level access control
- Multi-view support (Board, List, Table)

### ✅ Task Management
- Drag-and-drop Kanban board interface
- Rich task details and descriptions
- Task assignment and tracking
- Status management with custom columns
- Real-time updates

### 🤖 AI-Powered Features
- **Task Summarization**: Automatic project summaries using Google Gemini AI
- **Intelligent Q&A**: Ask questions about your projects and get AI-generated insights
- Context-aware responses based on project data

### 👤 User Management
- Google OAuth 2.0 authentication
- Secure JWT-based session management
- User profile and settings
- Invitation system for team collaboration

### 🎭 Role-Based Access Control
7 comprehensive roles with defined permissions:
- **System Admin**: Full system control
- **Project Manager**: Project-level management
- **Developer**: Development tasks and updates
- **Maintainer**: Maintenance and support
- **Tester**: Testing and quality assurance
- **Admin**: Organization administration
- **Member**: Basic access and participation

### 🎨 User Experience
- **Dark/Light Theme**: Seamless theme switching
- **Responsive Design**: Works on desktop, tablet, and mobile
- **Modern UI**: Clean, Notion-inspired interface
- **Smooth Animations**: Polished user interactions

---

## 🛠️ Tech Stack

### Frontend
- **Framework**: React 19 with TypeScript
- **State Management**: Redux Toolkit
- **Routing**: React Router v7
- **Styling**: Tailwind CSS v4
- **Build Tool**: Vite
- **HTTP Client**: Fetch API

### Backend
- **Runtime**: Node.js with TypeScript
- **Framework**: Express.js
- **Database**: MongoDB with Mongoose ODM
- **Authentication**: Passport.js (Google OAuth 2.0) + JWT
- **AI Integration**: Google Generative AI (Gemini)
- **Containerization**: Docker & Docker Compose

### Development Tools
- **TypeScript**: End-to-end type safety
- **ESLint**: Code quality and consistency
- **Nodemon**: Development auto-reload
- **ts-node**: TypeScript execution

---

## 🏗️ Architecture

### System Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                         Client Layer                         │
│  ┌────────────┐  ┌──────────────┐  ┌────────────────────┐  │
│  │  Landing   │  │  Dashboard   │  │  Project Manager   │  │
│  │    Page    │  │   (Multi-    │  │   (Kanban Board)   │  │
│  └────────────┘  │  Organization)│  └────────────────────┘  │
│                  └──────────────┘                           │
└─────────────────────────────────────────────────────────────┘
                            ↕ REST API
┌─────────────────────────────────────────────────────────────┐
│                      Application Layer                       │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────────┐  │
│  │ Auth Service │  │   AI Service  │  │  RBAC Middleware │  │
│  │  (Passport/  │  │   (Gemini)    │  │  (Permissions)   │  │
│  │     JWT)     │  └──────────────┘  └──────────────────┘  │
│  └──────────────┘                                           │
│  ┌──────────────────────────────────────────────────────┐  │
│  │           MVC Controllers & Services                  │  │
│  │  (User, Org, Project, Task, Invitation, Kanban)      │  │
│  └──────────────────────────────────────────────────────┘  │
└─────────────────────────────────────────────────────────────┘
                            ↕
┌─────────────────────────────────────────────────────────────┐
│                       Data Layer                             │
│  ┌────────────────────────────────────────────────────────┐ │
│  │           MongoDB (Multi-tenant Database)              │ │
│  │  Models: User, Organization, Project, Task,           │ │
│  │          Invitation, KanbanBoardSection, Tenant        │ │
│  └────────────────────────────────────────────────────────┘ │
└─────────────────────────────────────────────────────────────┘
```

### Frontend Architecture

```
App.tsx (Redux Provider + Theme Provider)
  │
  ├─ AppLayout (Main Layout with Theme Toggle)
  │    │
  │    └─ AppRoutes (React Router)
  │         │
  │         ├─ / → LandingPage (Public)
  │         ├─ /dashboard → DashboardWrapper → OrganizationSelector
  │         ├─ /organization/:orgId → OrganizationWrapper → OrganizationDashboard
  │         ├─ /project/:projectId → ProjectWrapper → ProjectDashboard
  │         └─ /settings → SettingsWrapper → UserSettings
  │
  └─ Redux Store
       ├─ authSlice (User authentication state)
       ├─ organizationSlice (Organizations & selection)
       ├─ projectSlice (Projects & selection)
       └─ taskSlice (Tasks management)
```

### Backend Architecture (MVC Pattern)

```
src/
├── config/
│   └── passport.ts           # OAuth configuration
├── controllers/              # Route handlers
│   ├── userController.ts
│   ├── organizationController.ts
│   ├── projectController.ts
│   ├── taskController.ts
│   ├── aiController.ts
│   ├── invitationController.ts
│   └── kanbanBoardSectionController.ts
├── services/                 # Business logic
│   ├── aiService.ts
│   ├── tenantService.ts
│   └── tenantDatabaseManager.ts
├── models/                   # Mongoose schemas
│   ├── User.ts
│   ├── Organization.ts
│   ├── Project.ts
│   ├── Task.ts
│   └── ...
├── routes/                   # API endpoints
├── middleware/               # Auth & tenant middleware
└── index.ts                  # Server entry point
```

---

## 🚀 Getting Started

### Prerequisites

- **Node.js**: v18+ recommended
- **MongoDB**: v6+ (local or MongoDB Atlas)
- **Google OAuth Credentials**: For authentication
- **Google Gemini API Key**: For AI features

### Installation

1. **Clone the repository**
   ```bash
   git clone <repository-url>
   cd project-management
   ```

2. **Backend Setup**
   ```bash
   cd backend
   npm install
   ```

3. **Create Backend Environment File**
   
   Create `backend/.env`:
   ```env
   # Server Configuration
   PORT=5000
   NODE_ENV=development
   
   # Database
   MONGODB_URI=mongodb://localhost:27017/project-management
   
   # JWT Secret
   JWT_SECRET=your-super-secret-jwt-key-change-this-in-production
   
   # Google OAuth
   GOOGLE_CLIENT_ID=your-google-client-id.apps.googleusercontent.com
   GOOGLE_CLIENT_SECRET=your-google-client-secret
   
   # Frontend URL (for CORS and redirects)
   FRONTEND_URL=http://localhost:5173

4. **Frontend Setup**
   ```bash
   cd ../frontend
   npm install
   ```

### Running Locally

1. **Start MongoDB** (if running locally)
   ```bash
   mongod
   ```

2. **Start Backend**
   ```bash
   cd backend
   npm run dev
   # Server runs on http://localhost:5000
   ```

3. **Start Frontend** (in a new terminal)
   ```bash
   cd frontend
   npm run dev
   # App runs on http://localhost:5173
   ```

4. **Access the Application**
   
   Open your browser and navigate to: `http://localhost:5173`

---

## 📂 Project Structure

```
project-management/
│
├── backend/                      # Node.js + Express + TypeScript
│   ├── src/
│   │   ├── config/              # Passport & app configuration
│   │   ├── controllers/         # Request handlers
│   │   ├── middleware/          # Auth & tenant middleware
│   │   ├── models/              # Mongoose schemas
│   │   ├── routes/              # API route definitions
│   │   ├── services/            # Business logic layer
│   │   └── index.ts             # Server entry point
│   ├── ecosystem.config.js      # PM2 configuration
│   ├── package.json
│   └── tsconfig.json
│
└── frontend/                     # React + TypeScript + Vite
    ├── src/
    │   ├── components/          # React components
    │   │   ├── AppLayout.tsx
    │   │   ├── LandingPage.tsx
    │   │   ├── DashboardLayout.tsx
    │   │   ├── OrganizationDashboard.tsx
    │   │   ├── ProjectDashboard.tsx
    │   │   ├── KanbanBoard.tsx
    │   │   └── ...
    │   ├── contexts/            # React contexts (Theme)
    │   ├── hooks/               # Custom React hooks
    │   ├── routes/              # Route wrappers & definitions
    │   ├── services/            # API service layer
    │   ├── store/               # Redux Toolkit store & slices
    │   ├── types/               # TypeScript type definitions
    │   ├── App.tsx
    │   └── main.tsx
    ├── package.json
    ├── vite.config.ts
    └── tsconfig.json
```

---

## 🎯 Features in Detail

### 1. Multi-Tenant Architecture
- Each organization operates in isolation
- Secure data separation
- Scalable design for enterprise use

### 2. Authentication Flow
```
User → Google OAuth → Backend Verification → JWT Token → Secure Session
```
- Secure, industry-standard authentication
- No password management required
- Seamless user experience

### 3. AI Integration
- **Summarization**: Get instant project summaries
- **Q&A**: Ask questions about project status, tasks, and team members
- Powered by Google's Gemini AI
- Context-aware responses

### 4. Customizable Kanban Boards
- Drag-and-drop task management
- Custom column creation
- Visual project tracking
- Real-time updates

### 5. Permission System
Fine-grained access control across three levels:
- **Organization Level**: Manage org settings, members
- **Project Level**: Create, edit, delete projects
- **Task Level**: Create, assign, update, delete tasks

---

## 📡 API Documentation

### Authentication
```
POST   /api/auth/google          # Google OAuth callback
GET    /api/auth/success          # Auth success handler
GET    /api/auth/logout           # Logout user
```

### Organizations
```
GET    /api/organizations                    # Get all organizations
POST   /api/organizations                    # Create organization
GET    /api/organizations/:id                # Get organization details
PUT    /api/organizations/:id                # Update organization
DELETE /api/organizations/:id                # Delete organization
GET    /api/organizations/:id/members        # Get org members
```

### Projects
```
GET    /api/projects                         # Get all projects
POST   /api/projects                         # Create project
GET    /api/projects/:id                     # Get project details
PUT    /api/projects/:id                     # Update project
DELETE /api/projects/:id                     # Delete project
PUT    /api/projects/:id/columns             # Update project columns
```

### Tasks
```
GET    /api/tasks                            # Get all tasks
POST   /api/tasks                            # Create task
GET    /api/tasks/:id                        # Get task details
PUT    /api/tasks/:id                        # Update task
DELETE /api/tasks/:id                        # Delete task
GET    /api/tasks/project/:projectId         # Get tasks by project
```

### AI Features
```
POST   /api/ai/summarize                     # Get AI summary
POST   /api/ai/ask                           # Ask AI question
```

### Invitations
```
GET    /api/invitations                      # Get user invitations
POST   /api/invitations                      # Create invitation
PUT    /api/invitations/:id/accept           # Accept invitation
DELETE /api/invitations/:id                  # Decline invitation
```

---

## 🚢 Deployment

### Docker Deployment (Recommended)

The application is containerized using Docker for easy deployment on any cloud platform (AWS, Azure, GCP, DigitalOcean, etc.).

#### Prerequisites
- Docker and Docker Compose installed
- MongoDB Atlas account (or any cloud MongoDB service)
- Google OAuth credentials configured
- Google Gemini API key

#### Deployment Steps

1. **Clone the Repository**
   ```bash
   git clone <repository-url>
   cd project-management
   ```

2. **Configure Environment Variables**
   
   Create a `.env` file in the root directory:
   ```env
   # Server Configuration
   PORT=5000
   NODE_ENV=production
   
   # Database (Use MongoDB Atlas or any cloud MongoDB)
   MONGODB_URI=mongodb+srv://username:password@cluster.mongodb.net/dbname
   
   # JWT Secret (Generate a strong secret)
   JWT_SECRET=your-super-secret-jwt-key-change-this-in-production
   
   # Google OAuth (Production credentials)
   GOOGLE_CLIENT_ID=your-google-client-id.apps.googleusercontent.com
   GOOGLE_CLIENT_SECRET=your-google-client-secret
   
   # Frontend URL (Your production domain)
   FRONTEND_URL=https://yourdomain.com
   
   # Google Gemini AI
   GEMINI_API_KEY=your-gemini-api-key
   
   # API URL for frontend
   VITE_API_URL=https://api.yourdomain.com
   VITE_GOOGLE_CLIENT_ID=your-google-client-id.apps.googleusercontent.com
   ```

3. **Build and Start Containers**
   ```bash
   docker-compose up -d --build
   ```
   
   This will:
   - Build the backend Docker image
   - Build the frontend Docker image
   - Start both services
   - Backend runs on port 5000
   - Frontend runs on port 5173 (or configured port)

4. **Verify Deployment**
   ```bash
   # Check running containers
   docker-compose ps
   
   # View logs
   docker-compose logs -f
   
   # View specific service logs
   docker-compose logs -f backend
   docker-compose logs -f frontend
   ```

5. **Configure Reverse Proxy (Nginx/Caddy)**
   
   Set up a reverse proxy to handle:
   - SSL/TLS certificates
   - Domain routing
   - Load balancing (if needed)
   
   Example Nginx configuration:
   ```nginx
   # Frontend
   server {
       listen 80;
       server_name yourdomain.com;
       
       location / {
           proxy_pass http://localhost:5173;
           proxy_http_version 1.1;
           proxy_set_header Upgrade $http_upgrade;
           proxy_set_header Connection 'upgrade';
           proxy_set_header Host $host;
           proxy_cache_bypass $http_upgrade;
       }
   }
   
   # Backend API
   server {
       listen 80;
       server_name api.yourdomain.com;
       
       location / {
           proxy_pass http://localhost:5000;
           proxy_http_version 1.1;
           proxy_set_header Upgrade $http_upgrade;
           proxy_set_header Connection 'upgrade';
           proxy_set_header Host $host;
           proxy_cache_bypass $http_upgrade;
       }
   }
   ```

6. **Useful Docker Commands**
   ```bash
   # Stop containers
   docker-compose down
   
   # Rebuild after code changes
   docker-compose up -d --build
   
   # View resource usage
   docker stats
   
   # Execute commands in container
   docker-compose exec backend sh
   
   # Remove all containers and volumes
   docker-compose down -v
   ```

### Alternative: Manual Deployment

If you prefer not to use Docker:

1. **Backend Deployment**
   ```bash
   cd backend
   npm install
   npm run build
   npm start
   ```

2. **Frontend Deployment**
   ```bash
   cd frontend
   npm install
   npm run build
   # Deploy dist folder to static hosting (Vercel, Netlify, etc.)
   ```

### Cloud Deployment Platforms

- **AWS**: EC2, ECS, or App Runner with Docker
- **Azure**: Container Instances or App Service
- **Google Cloud**: Cloud Run or GKE
- **DigitalOcean**: App Platform or Droplets with Docker
- **Railway/Render**: Direct Docker deployment

### Important Security Notes

- Always use strong, unique secrets for `JWT_SECRET`
- Use environment variables for all sensitive data
- Enable HTTPS in production
- Use MongoDB Atlas IP whitelist for added security
- Keep Docker images updated
- Regularly update dependencies

---

## 📸 Screenshots

### Landing Page
Modern, professional landing page with Google OAuth integration and feature highlights.

![Landing Page](https://manjunath-files.s3.ap-south-1.amazonaws.com/images/landingpage.JPG)

### Main Dashboard
Multi-organization dashboard with quick access to all your projects and workspaces.

![Main Dashboard](https://manjunath-files.s3.ap-south-1.amazonaws.com/images/mainpage.JPG)

### Kanban Board
Drag-and-drop task management with customizable columns and intuitive interface.

![Kanban Board](https://manjunath-files.s3.ap-south-1.amazonaws.com/images/borad.JPG)

### Board Settings
Customize your board columns, manage sections, and configure project preferences.

![Board Settings](https://manjunath-files.s3.ap-south-1.amazonaws.com/images/boardsetting.JPG)

### Task Creation
Create detailed tasks with descriptions, assignments, and status tracking.

![Task Creation](https://manjunath-files.s3.ap-south-1.amazonaws.com/images/task.JPG)

### AI Chat Assistant
Interact with AI-powered chat assistant for project insights and intelligent Q&A.

![Chat Assistant](https://manjunath-files.s3.ap-south-1.amazonaws.com/images/chatassistent.JPG)

### AI Summary
Get instant AI-generated summaries of your projects and tasks using Google Gemini.

![AI Summary](https://manjunath-files.s3.ap-south-1.amazonaws.com/images/summarry.JPG)

### Settings Menu
Access user settings, preferences, and account management options.

![Settings Menu](https://manjunath-files.s3.ap-south-1.amazonaws.com/images/settingmenu.JPG)

### User Settings
Manage your profile, notifications, and personal preferences.

![User Settings](https://manjunath-files.s3.ap-south-1.amazonaws.com/images/usersettings.JPG)

---

## 🔮 Future Enhancements

- [ ] Real-time collaboration with WebSockets
- [ ] Advanced analytics and reporting dashboards
- [ ] File attachments for tasks
- [ ] Comments and discussions on tasks
- [ ] Email notifications for task updates
- [ ] Calendar view for deadlines
- [ ] Time tracking and productivity metrics
- [ ] Mobile app (React Native)
- [ ] Integrations (Slack, GitHub, Jira)
- [ ] Advanced AI features (task recommendations, deadline predictions)

---

## 👨‍💻 Author

**Manjunath**

A full-stack developer passionate about building scalable, user-centric applications with modern technologies.

### Technical Skills Demonstrated

- **Frontend**: React, TypeScript, Redux Toolkit, React Router, Tailwind CSS
- **Backend**: Node.js, Express.js, MongoDB, Mongoose
- **Authentication**: OAuth 2.0, JWT, Passport.js
- **AI Integration**: Google Gemini API
- **Architecture**: MVC pattern, Multi-tenant systems, RBAC
- **DevOps**: PM2, Environment configuration, Production deployment
- **Best Practices**: TypeScript for type safety, modular code structure, secure authentication

---

## 📝 License

This project is developed as a portfolio project. All rights reserved.

---

## 🙏 Acknowledgments

- Google Gemini AI for intelligent features
- React and the open-source community
- MongoDB for flexible data modeling
- Tailwind CSS for rapid UI development

---

## 📞 Contact

For any inquiries or opportunities, please reach out:

- **Email**: [Your Email]
- **LinkedIn**: [Your LinkedIn]
- **Portfolio**: [Your Portfolio URL]
- **GitHub**: [Your GitHub]

---

**⭐ If you like this project, please consider giving it a star!**
