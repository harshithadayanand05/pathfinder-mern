import mongoose from 'mongoose';

const roadmapStepSchema = new mongoose.Schema(
  {
    step: { type: String, required: true, trim: true },
    resource: { type: String, trim: true },
    hours: { type: Number, min: 0 },
  },
  { _id: false }
);

const careerDomainSchema = new mongoose.Schema(
  {
    key: { type: String, required: true, unique: true, trim: true, lowercase: true },
    name: { type: String, required: true, trim: true },
    short: { type: String, required: true, trim: true },
    icon: { type: String, default: '' },
    color: { type: String, default: '#6C63FF' },
    category: { type: String, trim: true },
    about: { type: String, required: true },
    day_in_life: { type: String, default: '' },
    skills: [{ type: String, trim: true }],
    roadmap: [roadmapStepSchema],
    // Kept flexible so the original data's nested structure is preserved exactly
    levels: { type: mongoose.Schema.Types.Mixed },
    projects: { type: mongoose.Schema.Types.Mixed },
    certs: { type: mongoose.Schema.Types.Mixed },
  },
  {
    timestamps: true,
    toJSON: { versionKey: false },
  }
);

const CareerDomain = mongoose.model('CareerDomain', careerDomainSchema);

export default CareerDomain;