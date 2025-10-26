import mongoose, { Document, Schema } from 'mongoose';

export interface IInvitation extends Document {
  email: string;
  organization: mongoose.Types.ObjectId;
  invitedBy: mongoose.Types.ObjectId;
  role: string;
  status: 'pending' | 'accepted' | 'declined';
  token: string;
  expiresAt: Date;
  createdAt: Date;
}

const InvitationSchema: Schema = new Schema({
  email: {
    type: String,
    required: true
  },
  organization: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Organization',
    required: true
  },
  invitedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  role: {
    type: String,
    required: true,
    enum: ['systemAdmin', 'projectManager', 'developer', 'maintainer', 'tester', 'admin', 'member'],
    default: 'member'
  },
  status: {
    type: String,
    enum: ['pending', 'accepted', 'declined'],
    default: 'pending'
  },
  token: {
    type: String,
    required: true,
    unique: true
  },
  expiresAt: {
    type: Date,
    required: true
  }
}, {
  timestamps: true
});

export default mongoose.model<IInvitation>('Invitation', InvitationSchema);