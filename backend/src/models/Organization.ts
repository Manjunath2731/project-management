import mongoose, { Document, Schema } from 'mongoose';

// NOTE: This model represents a minimal organization reference in the main database.
// Detailed organization data should be stored in tenant-specific databases only.
// This reference contains only the essential metadata needed for cross-tenant operations.

export interface IOrganization extends Document {
  name: string;
  description: string;
  owner: mongoose.Types.ObjectId;
  members: {
    user: mongoose.Types.ObjectId;
    role: 'admin' | 'member';
    joinedAt: Date;
  }[];
  tenant: mongoose.Types.ObjectId; // Reference to the tenant
  projects: mongoose.Types.ObjectId[]; // Reference to projects (optional)
  createdAt: Date;
  updatedAt: Date;
}

const OrganizationSchema: Schema = new Schema({
  name: {
    type: String,
    required: true,
    trim: true
  },
  description: {
    type: String,
    required: true
  },
  owner: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  members: [{
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true
    },
    role: {
      type: String,
      enum: ['admin', 'member'],
      default: 'member'
    },
    joinedAt: {
      type: Date,
      default: Date.now
    }
  }],
  tenant: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Tenant'
  },
  projects: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Project'
  }]
}, {
  timestamps: true
});

export default mongoose.model<IOrganization>('Organization', OrganizationSchema);