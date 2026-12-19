import mongoose from 'mongoose';

const moodEntrySchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    moodLabel: {
      type: String,
      enum: ['Happy', 'Neutral', 'Stressed', 'Anxious', 'Burned Out'],
      required: true,
    },
    moodScore: { type: Number, required: true, min: 1, max: 10 },
    stressLevel: { type: Number, required: true, min: 1, max: 10 },
    energyLevel: { type: Number, required: true, min: 1, max: 10 },
    note: { type: String, default: '', maxlength: 1000 },
    crisisTriggered: { type: Boolean, default: false },
  },
  { timestamps: true }
);

moodEntrySchema.index({ userId: 1, createdAt: -1 });

export default mongoose.model('MoodEntry', moodEntrySchema);
