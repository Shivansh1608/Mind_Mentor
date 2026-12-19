import mongoose from 'mongoose';

const taskSchema = new mongoose.Schema(
  {
    taskId: { type: String, required: true },
    title: { type: String, required: true },
    resourceLabel: { type: String, default: '' },
    resourceUrl: { type: String, default: '' },
    completed: { type: Boolean, default: false },
    completedAt: { type: Date, default: null },
  },
  { _id: false }
);

const stageSchema = new mongoose.Schema(
  {
    stageKey: {
      type: String,
      enum: ['foundation', 'development', 'professional', 'expert'],
      required: true,
    },
    title: { type: String, required: true },
    description: { type: String, required: true },
    order: { type: Number, required: true },
    tasks: { type: [taskSchema], default: [] },
  },
  { _id: false }
);

const careerRoadmapSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
    targetRole: { type: String, required: true },
    stages: { type: [stageSchema], default: [] },
    usedFallback: { type: Boolean, default: false },
  },
  { timestamps: true }
);

export default mongoose.model('CareerRoadmap', careerRoadmapSchema);
