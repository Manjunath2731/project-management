import mongoose, { Document, Schema } from 'mongoose';

export interface IKanbanBoardSection extends Document {
    title: string;
    color: string;
    order: number;
    organization: mongoose.Types.ObjectId;
    tenant: mongoose.Types.ObjectId;
    createdAt: Date;
    updatedAt: Date;
}

const KanbanBoardSectionSchema: Schema = new Schema({
    title: {
        type: String,
        required: true,
        trim: true
    },
    color: {
        type: String,
        required: true
    },
    order: {
        type: Number,
        required: true,
        default: 0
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

export default mongoose.model<IKanbanBoardSection>('KanbanBoardSection', KanbanBoardSectionSchema);