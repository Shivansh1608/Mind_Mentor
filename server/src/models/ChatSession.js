import mongoose from 'mongoose';

const chatMessageSchema = new mongoose.Schema(
  {
    role: { type: String, enum: ['user', 'assistant'], required: true },
    text: { type: String, required: true, maxlength: 4000 },
    crisisTriggered: { type: Boolean, default: false },
    disclaimer: { type: String, default: '' },
    createdAt: { type: Date, default: Date.now },
  },
  { _id: false }
);

const chatSessionSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    mode: { type: String, enum: ['support', 'career'], required: true },
    messages: { type: [chatMessageSchema], default: [] },
  },
  { timestamps: true }
);

chatSessionSchema.index({ userId: 1, mode: 1, updatedAt: -1 });

export default mongoose.model('ChatSession', chatSessionSchema);
