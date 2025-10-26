import mongoose, { Document, Schema } from 'mongoose';

export interface ITenant extends Document {
  name: string;
  slug: string; // Unique identifier for the tenant
  organization: mongoose.Types.ObjectId; // Reference to the organization
  databaseName: string; // Database name for this tenant
  databaseConnectionString: string; // Connection string for tenant database
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const TenantSchema: Schema = new Schema({
  name: {
    type: String,
    required: true
  },
  slug: {
    type: String,
    required: true,
    unique: true,
    lowercase: true,
    trim: true
  },
  organization: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Organization',
    required: true
  },
  databaseName: {
    type: String,
    required: true,
    unique: true
  },
  databaseConnectionString: {
    type: String,
    required: true
  },
  isActive: {
    type: Boolean,
    default: true
  }
}, {
  timestamps: true
});

export default mongoose.model<ITenant>('Tenant', TenantSchema);