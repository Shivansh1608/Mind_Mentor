import mongoose from 'mongoose';

const careerGraphSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
    targetRole: { type: String, default: 'Full Stack Developer' },
    resumeText: { type: String, default: '', maxlength: 8000 },
    githubUsername: { type: String, default: '', maxlength: 100 },
    linkedinSummary: { type: String, default: '', maxlength: 3000 },
    leetcodeSummary: { type: String, default: '', maxlength: 1000 },
    extractedSkills: { type: [String], default: [] },
    missingSkills: { type: [String], default: [] },
    nodes: { type: [mongoose.Schema.Types.Mixed], default: [] },
    edges: { type: [mongoose.Schema.Types.Mixed], default: [] },
    usedFallback: { type: Boolean, default: false },
  },
  { timestamps: true }
);

export default mongoose.model('CareerGraph', careerGraphSchema);
