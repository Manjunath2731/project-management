import mongoose, { Document, Schema } from 'mongoose';

export interface IProject extends Document {
  name: string;
  description: string;
  createdDate: Date;
  organization: mongoose.Types.ObjectId;
  tenant: mongoose.Types.ObjectId; // Reference to tenant
}

// NOTE: This model should ONLY be used for tenant-specific databases.
// Projects should NOT be stored in the main database.
// For main database operations, use the tenant-specific models from TenantDatabaseManager.

const ProjectSchema: Schema = new Schema({
  name: {
    type: String,
    required: true,
    trim: true
  },
  description: {
    type: String,
    required: true
  },
  createdDate: {
    type: Date,
    default: Date.now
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

export default mongoose.model<IProject>('Project', ProjectSchema);