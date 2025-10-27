import dotenv from 'dotenv';
// Load environment variables first
dotenv.config();

import express, { Application, Request, Response } from 'express';
import mongoose from 'mongoose';
import cors from 'cors';
import passport from './config/passport';
import { TenantService } from './services/tenantService';
import { TenantDatabaseManager } from './services/tenantDatabaseManager';

// Import routes
import projectRoutes from './routes/projectRoutes';
import taskRoutes from './routes/taskRoutes';
import aiRoutes from './routes/aiRoutes';
import authRoutes from './routes/authRoutes';
import userRoutes from './routes/userRoutes';
import organizationRoutes from './routes/organizationRoutes';
import tenantRoutes from './routes/tenantRoutes';
import invitationRoutes from './routes/invitationRoutes';
import kanbanBoardSectionRoutes from './routes/kanbanBoardSectionRoutes';

// Import middleware
import { authenticateToken } from './middleware/authMiddleware';
import { setTenantContext, getTenantDatabase } from './middleware/tenantMiddleware';

const app: Application = express();
const PORT = process.env.PORT || 5000;

// Configure CORS with specific options for OAuth
const corsOptions = {
  origin: process.env.FRONTEND_URL || 'http://localhost:5173',
  credentials: true,
  optionsSuccessStatus: 200
};

// Middleware
app.use(cors(corsOptions));
app.use(express.json());
app.use(passport.initialize());

// Basic route
app.get('/', (req: Request, res: Response) => {
  res.send('Project Management API is running!');
});

// Auth routes (no authentication required)
app.use('/api/auth', authRoutes);

// Protected routes (authentication required)
// Apply tenant middleware to routes that might need tenant context
app.use('/api/projects', authenticateToken, setTenantContext, getTenantDatabase, projectRoutes);
app.use('/api/tasks', authenticateToken, setTenantContext, getTenantDatabase, taskRoutes);
app.use('/api/ai', authenticateToken, aiRoutes);
app.use('/api/users', authenticateToken, userRoutes);
app.use('/api/organizations', authenticateToken, organizationRoutes);
app.use('/api/tenants', authenticateToken, tenantRoutes);
app.use('/api', authenticateToken, invitationRoutes);
app.use('/api/kanban-board-sections', authenticateToken, kanbanBoardSectionRoutes);

// Connect to MongoDB
const connectDB = async () => {
  try {
    const conn = await mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/projectmanagement');
    console.log(`MongoDB Connected: ${conn.connection.host}`);
    
    // Create tenant indexes
    await TenantService.createTenantIndexes();
  } catch (error) {
    console.error('Error connecting to MongoDB:', error);
    process.exit(1);
  }
};

// Graceful shutdown
process.on('SIGINT', async () => {
  console.log('Shutting down gracefully...');
  await TenantDatabaseManager.closeAllTenantConnections();
  process.exit(0);
});

// Start server
app.listen(PORT, async () => {
  console.log(`Server is running on port ${PORT}`);
  await connectDB();
});