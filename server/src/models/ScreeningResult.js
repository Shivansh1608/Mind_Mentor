import mongoose from 'mongoose';

const screeningResultSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    answers: {
      type: [Number],
      required: true,
      validate: {
        validator: (arr) => Array.isArray(arr) && arr.length === 70,
        message: 'Screening requires exactly 70 answers.',
      },
    },
    subscaleScores: { type: mongoose.Schema.Types.Mixed, required: true },
    overallIndex: { type: Number, required: true, min: 0, max: 100 },
    summary: { type: String, required: true },
    strengths: { type: [String], default: [] },
    suggestions: { type: [String], default: [] },
    whenToSeekHelp: { type: String, required: true },
    usedFallback: { type: Boolean, default: false },
    crisisTriggered: { type: Boolean, default: false },
    disclaimer: { type: String, required: true },
  },
  { timestamps: true }
);

screeningResultSchema.index({ userId: 1, createdAt: -1 });

export default mongoose.model('ScreeningResult', screeningResultSchema);
