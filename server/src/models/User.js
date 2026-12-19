import mongoose from 'mongoose';

const badgeSchema = new mongoose.Schema(
  {
    id: { type: String, required: true },
    name: { type: String, required: true },
    description: { type: String, required: true },
    unlockedAt: { type: Date, default: Date.now },
  },
  { _id: false }
);

const userSchema = new mongoose.Schema(
  {
    firstName: { type: String, required: true, trim: true, maxlength: 60 },
    lastName: { type: String, default: '', trim: true, maxlength: 60 },
    name: { type: String, required: true, trim: true, maxlength: 125 },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    passwordHash: { type: String, required: true, select: false },
    role: { type: String, enum: ['user'], default: 'user' },
    targetRole: { type: String, default: '', trim: true, maxlength: 120 },
    skills: { type: [String], default: [] },
    bio: { type: String, default: '', maxlength: 2000 },
    language: { type: String, enum: ['en', 'hi', 'hinglish', 'es'], default: 'en' },
    motionEnabled: { type: Boolean, default: true },
    consentSelfCheckForCareer: { type: Boolean, default: false },
    consentSafetyContentLogging: { type: Boolean, default: false },
    xp: { type: Number, default: 0, min: 0 },
    level: { type: Number, default: 1, min: 1 },
    streak: { type: Number, default: 0, min: 0 },
    lastQualifyingDate: { type: String, default: null },
    dailyXpTracker: {
      date: { type: String, default: '' },
      moodCount: { type: Number, default: 0 },
      chatCount: { type: Number, default: 0 },
    },
    awardedKeys: { type: [String], default: [] },
    badges: { type: [badgeSchema], default: [] },
  },
  { timestamps: true }
);

userSchema.methods.toSafeJSON = function toSafeJSON() {
  return {
    id: this._id.toString(),
    firstName: this.firstName,
    lastName: this.lastName,
    name: this.name,
    email: this.email,
    role: this.role,
    targetRole: this.targetRole,
    skills: this.skills,
    bio: this.bio,
    language: this.language,
    motionEnabled: this.motionEnabled,
    consentSelfCheckForCareer: this.consentSelfCheckForCareer,
    consentSafetyContentLogging: this.consentSafetyContentLogging,
    xp: this.xp,
    level: this.level,
    streak: this.streak,
    lastQualifyingDate: this.lastQualifyingDate,
    badges: this.badges,
    createdAt: this.createdAt,
  };
};

export default mongoose.model('User', userSchema);
