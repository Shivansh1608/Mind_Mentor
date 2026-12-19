import mongoose from 'mongoose';

const safetyEventSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', index: true },
    source: {
      type: String,
      enum: ['chat_support', 'chat_career', 'mood_journal', 'screening'],
      required: true,
    },
    category: { type: String, required: true },
    direction: { type: String, enum: ['input', 'output'], default: 'input' },
    contentStored: { type: Boolean, default: false },
    redactedSnippet: { type: String, default: null },
  },
  { timestamps: true }
);

safetyEventSchema.index({ createdAt: -1 });

export default mongoose.model('SafetyEvent', safetyEventSchema);
