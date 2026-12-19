import mongoose from 'mongoose';

const screeningProgressSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
    answers: { type: mongoose.Schema.Types.Mixed, default: {} },
    currentQuestionIndex: { type: Number, default: 0, min: 0, max: 69 },
  },
  { timestamps: true }
);

export default mongoose.model('ScreeningProgress', screeningProgressSchema);
