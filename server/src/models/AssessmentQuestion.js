import mongoose from 'mongoose';

const assessmentQuestionSchema = new mongoose.Schema(
  {
    kind: { type: String, enum: ['interest', 'task'], required: true },
    // Position in the original list. Scoring depends on this order, so queries must sort by it.
    order: { type: Number, required: true, min: 0 },
    domain: { type: String, trim: true, lowercase: true }, // tasks only
    title: { type: String, trim: true },                    // tasks only
    question: { type: String, trim: true },                 // interest questions only
    prompt: { type: String, trim: true },                   // tasks only
    options: { type: mongoose.Schema.Types.Mixed, required: true },
    answer: { type: mongoose.Schema.Types.Mixed },          // tasks only
    explain: { type: String, trim: true },                  // tasks only
  },
  {
    timestamps: true,
    toJSON: { versionKey: false },
  }
);

assessmentQuestionSchema.index({ kind: 1, order: 1 });

const AssessmentQuestion = mongoose.model('AssessmentQuestion', assessmentQuestionSchema);

export default AssessmentQuestion;