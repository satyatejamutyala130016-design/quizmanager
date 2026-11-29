import mongoose, { Schema } from 'mongoose';

const userSchema = new Schema({
  username: { type: String, required: true, trim: true, minlength: 3 },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true },
  password: { type: String, required: true, select: false }
}, { timestamps: true });

const questionSchema = new Schema({
  questionText: { type: String, required: true },
  options: { type: [String], required: true, validate: [(v: string[]) => v.length === 4, 'Four options required'] },
  correctAnswer: { type: String, required: true },
  explanation: { type: String, required: true }
}, { _id: true });

const quizSchema = new Schema({
  title: { type: String, required: true },
  category: { type: String, required: true, index: true },
  difficulty: { type: String, enum: ['Easy', 'Moderate', 'Difficult'], required: true, index: true },
  description: String,
  questions: { type: [questionSchema], required: true }
}, { timestamps: true });
quizSchema.index({ category: 1, difficulty: 1 }, { unique: true });

const answerSchema = new Schema({
  questionId: { type: Schema.Types.ObjectId, required: true },
  selectedAnswer: { type: String, required: true },
  correctAnswer: String,
  isCorrect: Boolean,
  explanation: String
}, { _id: false });

const resultSchema = new Schema({
  userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  quizId: { type: Schema.Types.ObjectId, ref: 'Quiz', required: true },
  category: String,
  difficulty: String,
  score: { type: Number, required: true },
  totalQuestions: { type: Number, required: true },
  percentage: { type: Number, required: true },
  answers: [answerSchema],
  timeTakenSeconds: { type: Number, default: 0 },
  completedAt: { type: Date, default: Date.now }
});
resultSchema.index({ userId: 1, completedAt: -1 });

const attemptSchema = new Schema({
  userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  quizId: { type: Schema.Types.ObjectId, ref: 'Quiz', required: true },
  startedAt: { type: Date, default: Date.now },
  submittedAt: Date
}, { timestamps: true });
attemptSchema.index({ userId: 1, quizId: 1, submittedAt: 1 });

export const User = mongoose.model('User', userSchema);
export const Quiz = mongoose.model('Quiz', quizSchema);
export const Result = mongoose.model('Result', resultSchema);
export const Attempt = mongoose.model('Attempt', attemptSchema);
