import mongoose, { Document, Schema } from 'mongoose';

// Define the extended roles for team members
export type MemberRole = 'systemAdmin' | 'projectManager' | 'developer' | 'maintainer' | 'tester' | 'admin' | 'member';

export interface IOrganization extends Document {
  name: string;
  description: string;
  owner: mongoose.Types.ObjectId;
  members: {
    user: mongoose.Types.ObjectId;
    role: MemberRole;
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
      enum: ['systemAdmin', 'projectManager', 'developer', 'maintainer', 'tester', 'admin', 'member'],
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