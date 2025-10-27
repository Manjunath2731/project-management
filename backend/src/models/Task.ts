import mongoose, { Document, Schema } from 'mongoose';

export interface ITask extends Document {
  title: string;
  description: string;
  status: string; // Dynamic status matching KanbanBoardSection title
  projectId: mongoose.Types.ObjectId;
  organization: mongoose.Types.ObjectId;
  tenant: mongoose.Types.ObjectId; // Reference to tenant
  assignee?: mongoose.Types.ObjectId; // User assigned to this task
  createdBy: mongoose.Types.ObjectId; // User who created the task
  dueDate?: Date;
  priority: 'low' | 'medium' | 'high';
}

// NOTE: This model should ONLY be used for tenant-specific databases.
// Tasks should NOT be stored in the main database.
// For main database operations, use the tenant-specific models from TenantDatabaseManager.

const TaskSchema: Schema = new Schema({
  title: {
    type: String,
    required: true,
    trim: true
  },
  description: {
    type: String,
    required: true
  },
  status: {
    type: String,
    required: true,
    default: 'To Do' // Default to first section title
  },
  projectId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Project',
    required: true
  },
  organization: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Organization',
    required: true
  },
  tenant: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Tenant'
  },
  assignee: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  createdBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  dueDate: {
    type: Date
  },
  priority: {
    type: String,
    enum: ['low', 'medium', 'high'],
    default: 'medium'
  }
}, {
  timestamps: true
});

export default mongoose.model<ITask>('Task', TaskSchema);