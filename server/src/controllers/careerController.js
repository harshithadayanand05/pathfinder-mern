import CareerDomain from '../models/CareerDomain.js';
import AssessmentQuestion from '../models/AssessmentQuestion.js';

export async function listDomains(req, res) {
  const domains = await CareerDomain.find().sort({ name: 1 });
  res.json({ domains });
}

export async function getDomain(req, res) {
  const domain = await CareerDomain.findOne({ key: req.params.key.toLowerCase() });
  if (!domain) {
    return res.status(404).json({ error: 'Domain not found' });
  }
  res.json({ domain });
}

// Questions come back in their original order, which the scoring depends on.
// Correct answers and explanations are left out so the client never sees them.
export async function listQuestions(req, res) {
  const questions = await AssessmentQuestion.find()
    .sort({ kind: 1, order: 1 })
    .select('-answer -explain');

  res.json({
    interest: questions.filter((q) => q.kind === 'interest'),
    tasks: questions.filter((q) => q.kind === 'task'),
  });
}