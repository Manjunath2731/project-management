import mongoose, { Document, Schema } from 'mongoose';

export interface ITask extends Document {
  title: string;
  description: string;
  status: 'todo' | 'inProgress' | 'done';
  projectId: mongoose.Types.ObjectId;
  organization: mongoose.Types.ObjectId;
  tenant: mongoose.Types.ObjectId; // Reference to tenant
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
    enum: ['todo', 'inProgress', 'done'],
    default: 'todo'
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
  }
}, {
  timestamps: true
});

export default mongoose.model<ITask>('Task', TaskSchema);