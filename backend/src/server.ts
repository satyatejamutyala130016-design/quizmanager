import 'dotenv/config';
import express, { NextFunction, Request, Response } from 'express';
import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import jwt, { JwtPayload } from 'jsonwebtoken';
import cookieParser from 'cookie-parser';
import cors from 'cors';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import { z } from 'zod';
import { Attempt, Quiz, Result, User } from './models.js';

declare global {
  namespace Express { interface Request { userId?: string } }
}

const app = express();
app.use(helmet());
app.use(cors({ origin: process.env.FRONTEND_URL || 'http://localhost:5173', credentials: true }));
app.use(express.json({ limit: '100kb' }));
app.use(cookieParser());

const authLimiter = rateLimit({ windowMs: 15 * 60 * 1000, limit: 30, standardHeaders: true });
const ok = (res: Response, data: unknown, status = 200) => res.status(status).json({ success: true, data });
const fail = (res: Response, message: string, status = 400) => res.status(status).json({ success: false, error: message });
const jwtSecret = () => {
  const secret = process.env.JWT_SECRET;
  if (!secret) throw new Error('JWT_SECRET is required');
  return secret;
};

function auth(req: Request, res: Response, next: NextFunction) {
  const token = req.cookies?.token;
  if (!token) return fail(res, 'Authentication required', 401);
  try {
    const payload = jwt.verify(token, jwtSecret()) as JwtPayload;
    req.userId = payload.sub as string;
    next();
  } catch {
    return fail(res, 'Invalid or expired session', 401);
  }
}
function setAuthCookie(res: Response, userId: string) {
  const token = jwt.sign({ sub: userId }, jwtSecret(), { expiresIn: '7d' });
  res.cookie('token', token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: process.env.NODE_ENV === 'production' ? 'strict' : 'lax',
    maxAge: 7 * 24 * 60 * 60 * 1000
  });
}
const objectId = z.string().regex(/^[0-9a-fA-F]{24}$/);

app.post('/api/auth/register', authLimiter, async (req, res) => {
  const schema = z.object({
    username: z.string().trim().min(3).max(30),
    email: z.email().trim().toLowerCase(),
    password: z.string().min(8).max(72),
    confirmPassword: z.string()
  }).refine(v => v.password === v.confirmPassword, { message: 'Passwords do not match', path: ['confirmPassword'] });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) return fail(res, parsed.error.issues[0].message, 422);
  const { username, email, password } = parsed.data;
  if (await User.findOne({ email })) return fail(res, 'Email is already registered', 409);
  const user = await User.create({ username, email, password: await bcrypt.hash(password, 12) });
  setAuthCookie(res, String(user._id));
  return ok(res, { id: user._id, username: user.username, email: user.email, createdAt: user.createdAt }, 201);
});

app.post('/api/auth/login', authLimiter, async (req, res) => {
  const parsed = z.object({ email: z.email().trim().toLowerCase(), password: z.string().min(1).max(72) }).safeParse(req.body);
  if (!parsed.success) return fail(res, 'Valid email and password are required', 422);
  const user = await User.findOne({ email: parsed.data.email }).select('+password');
  if (!user || !(await bcrypt.compare(parsed.data.password, user.password))) return fail(res, 'Invalid email or password', 401);
  setAuthCookie(res, String(user._id));
  return ok(res, { id: user._id, username: user.username, email: user.email, createdAt: user.createdAt });
});

app.post('/api/auth/logout', (_req, res) => {
  res.clearCookie('token', {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: process.env.NODE_ENV === 'production' ? 'strict' : 'lax'
  });
  return ok(res, { loggedOut: true });
});

app.get('/api/auth/me', auth, async (req, res) => {
  const user = await User.findById(req.userId);
  if (!user) return fail(res, 'User not found', 404);
  return ok(res, { id: user._id, username: user.username, email: user.email, createdAt: user.createdAt });
});

app.get('/api/quizzes/categories', async (_req, res) => {
  const categories = await Quiz.aggregate([
    { $group: { _id: '$category', quizzes: { $sum: 1 }, questions: { $sum: { $size: '$questions' } } } },
    { $sort: { _id: 1 } }
  ]);
  return ok(res, categories.map(c => ({ category: c._id, quizzes: c.quizzes, questionCount: c.questions })));
});

app.get('/api/quizzes', async (req, res) => {
  const page = Math.max(Number(req.query.page) || 1, 1);
  const limit = Math.min(Math.max(Number(req.query.limit) || 24, 1), 100);
  const filter: Record<string, unknown> = {};
  if (req.query.category) filter.category = req.query.category;
  if (req.query.difficulty) filter.difficulty = req.query.difficulty;
  const [items, total] = await Promise.all([
    Quiz.find(filter).select('title category difficulty description').sort({ category: 1, difficulty: 1 }).skip((page - 1) * limit).limit(limit),
    Quiz.countDocuments(filter)
  ]);
  return ok(res, { items, pagination: { page, limit, total, pages: Math.ceil(total / limit) } });
});

app.get('/api/quizzes/:id', async (req, res) => {
  if (!objectId.safeParse(req.params.id).success) return fail(res, 'Invalid quiz ID', 400);
  const quiz = await Quiz.findById(req.params.id).select('title category difficulty description');
  if (!quiz) return fail(res, 'Quiz not found', 404);
  return ok(res, quiz);
});

app.get('/api/quizzes/:id/questions', auth, async (req, res) => {
  if (!objectId.safeParse(req.params.id).success) return fail(res, 'Invalid quiz ID', 400);
  const quiz = await Quiz.findById(req.params.id);
  if (!quiz) return fail(res, 'Quiz not found', 404);
  await Attempt.updateOne({ userId: req.userId, quizId: quiz._id, submittedAt: { $exists: false } }, { $set: { startedAt: new Date() } });
  await Attempt.findOneAndUpdate(
    { userId: req.userId, quizId: quiz._id, submittedAt: { $exists: false } },
    { $setOnInsert: { userId: req.userId, quizId: quiz._id, startedAt: new Date() } },
    { upsert: true }
  );
  const questions = quiz.questions.map(q => ({ id: q._id, questionText: q.questionText, options: q.options, category: quiz.category, difficulty: quiz.difficulty }));
  return ok(res, { quiz: { id: quiz._id, title: quiz.title, category: quiz.category, difficulty: quiz.difficulty }, questions });
});

app.post('/api/quizzes/:id/submit', auth, async (req, res) => {
  if (!objectId.safeParse(req.params.id).success) return fail(res, 'Invalid quiz ID', 400);
  const parsed = z.object({
    answers: z.array(z.object({ questionId: objectId, selectedAnswer: z.string().min(1) })).max(10),
    timeTakenSeconds: z.number().int().min(0).max(900).optional()
  }).safeParse(req.body);
  if (!parsed.success) return fail(res, 'Invalid submission', 422);

  const quiz = await Quiz.findById(req.params.id);
  if (!quiz) return fail(res, 'Quiz not found', 404);
  const attempt = await Attempt.findOne({ userId: req.userId, quizId: quiz._id, submittedAt: { $exists: false } }).sort({ startedAt: -1 });
  if (!attempt) return fail(res, 'Quiz attempt expired or already submitted', 409);

  const claimed = await Attempt.updateOne({ _id: attempt._id, submittedAt: { $exists: false } }, { $set: { submittedAt: new Date() } });
  if (claimed.modifiedCount !== 1) return fail(res, 'Quiz attempt expired or already submitted', 409);
  let score = 0;
  const detailed = parsed.data.answers.map(answer => {
    const question = quiz.questions.find(q => String(q._id) === answer.questionId);
    if (!question) throw new Error('Unknown question');
    const isCorrect = question.correctAnswer === answer.selectedAnswer;
    if (isCorrect) score++;
    return { questionId: question._id, selectedAnswer: answer.selectedAnswer, correctAnswer: question.correctAnswer, isCorrect, explanation: question.explanation };
  });
  const totalQuestions = quiz.questions.length;
  const percentage = Math.round((score / totalQuestions) * 100);
  const result = await Result.create({
    userId: req.userId, quizId: quiz._id, category: quiz.category, difficulty: quiz.difficulty,
    score, totalQuestions, percentage, answers: detailed, timeTakenSeconds: parsed.data.timeTakenSeconds || 0
  });
  return ok(res, { id: result._id, score, correctAnswers: score, incorrectAnswers: totalQuestions - score, totalQuestions, percentage, passed: percentage >= 60, timeTakenSeconds: result.timeTakenSeconds, answers: detailed }, 201);
});

app.get('/api/results/my-results', auth, async (req, res) => {
  const page = Math.max(Number(req.query.page) || 1, 1);
  const limit = Math.min(Math.max(Number(req.query.limit) || 10, 1), 50);
  const filter: Record<string, unknown> = { userId: req.userId };
  if (req.query.category) filter.category = req.query.category;
  if (req.query.difficulty) filter.difficulty = req.query.difficulty;
  const sort: Record<string, 1 | -1> = req.query.sort === 'score' ? { percentage: -1 } : { completedAt: -1 };
  const [items, total] = await Promise.all([
    Result.find(filter).populate('quizId', 'title').sort(sort).skip((page - 1) * limit).limit(limit),
    Result.countDocuments(filter)
  ]);
  return ok(res, { items, pagination: { page, limit, total, pages: Math.ceil(total / limit) } });
});

app.get('/api/results/:id', auth, async (req, res) => {
  if (!objectId.safeParse(req.params.id).success) return fail(res, 'Invalid result ID', 400);
  const result = await Result.findOne({ _id: req.params.id, userId: req.userId }).populate('quizId', 'title');
  if (!result) return fail(res, 'Result not found', 404);
  return ok(res, result);
});

app.get('/api/users/profile', auth, async (req, res) => {
  const user = await User.findById(req.userId);
  if (!user) return fail(res, 'User not found', 404);
  const results = await Result.find({ userId: req.userId }).sort({ completedAt: -1 });
  const average = results.length ? Math.round(results.reduce((n, r) => n + r.percentage, 0) / results.length) : 0;
  const highest = results.length ? Math.max(...results.map(r => r.percentage)) : 0;
  const difficulty = (name: string) => results.filter(r => r.difficulty === name).length
    ? Math.round(results.filter(r => r.difficulty === name).reduce((n, r) => n + r.percentage, 0) / results.filter(r => r.difficulty === name).length)
    : 0;
  return ok(res, { id: user._id, username: user.username, email: user.email, createdAt: user.createdAt, totalAttempts: results.length, completedQuizzes: new Set(results.map(r => String(r.quizId))).size, averageScore: average, highestScore: highest, recentActivity: results.slice(0, 5), easyPerformance: difficulty('Easy'), moderatePerformance: difficulty('Moderate'), difficultPerformance: difficulty('Difficult') });
});

app.put('/api/users/profile', auth, async (req, res) => {
  const parsed = z.object({ username: z.string().trim().min(3).max(30) }).safeParse(req.body);
  if (!parsed.success) return fail(res, parsed.error.issues[0].message, 422);
  const user = await User.findByIdAndUpdate(req.userId, { username: parsed.data.username }, { new: true, runValidators: true });
  if (!user) return fail(res, 'User not found', 404);
  return ok(res, { id: user._id, username: user.username, email: user.email, createdAt: user.createdAt });
});

app.get('/api/users/dashboard-stats', auth, async (req, res) => {
  const [user, results, totalQuizzes] = await Promise.all([User.findById(req.userId), Result.find({ userId: req.userId }).sort({ completedAt: -1 }), Quiz.countDocuments()]);
  if (!user) return fail(res, 'User not found', 404);
  const average = results.length ? Math.round(results.reduce((n, r) => n + r.percentage, 0) / results.length) : 0;
  const highest = results.length ? Math.max(...results.map(r => r.percentage)) : 0;
  const categoryMap = new Map<string, number>();
  const difficultyMap = new Map<string, number>();
  results.forEach(r => { const category = r.category || 'General'; categoryMap.set(category, (categoryMap.get(category) || 0) + r.percentage); });
  results.forEach(r => { const difficulty = r.difficulty || 'Easy'; difficultyMap.set(difficulty, (difficultyMap.get(difficulty) || 0) + r.percentage); });
  const countCategory = (category: string) => results.filter(r => (r.category || 'General') === category).length;
  const countDifficulty = (difficulty: string) => results.filter(r => (r.difficulty || 'Easy') === difficulty).length;
  const categoryPerformance = [...categoryMap].map(([name, total]) => ({ name, value: Math.round(total / countCategory(name)) }));
  const performanceByDifficulty = [...difficultyMap].map(([name, total]) => ({ name, value: Math.round(total / countDifficulty(name)) }));
  const popularCategories = [...categoryMap].map(([name]) => ({ name, count: countCategory(name) })).sort((a, b) => b.count - a.count).slice(0, 5);
  const weeklyPerformance = results.slice(0, 7).reverse().map(r => ({ date: r.completedAt.toISOString().slice(5, 10), score: r.percentage }));
  return ok(res, { username: user.username, totalQuizzes, totalCompleted: results.length, averagePercentage: average, highestPercentage: highest, recentActivity: results.slice(0, 5), popularCategories, performanceByDifficulty, categoryPerformance, weeklyPerformance, learningProgress: Math.min(Math.round((new Set(results.map(r => String(r.quizId))).size / Math.max(totalQuizzes, 1)) * 100), 100) });
});

app.use((_req, res) => fail(res, 'Route not found', 404));
app.use((error: unknown, _req: Request, res: Response, _next: NextFunction) => {
  console.error(error);
  return fail(res, 'An unexpected error occurred', 500);
});

async function start() {
  const uri = process.env.MONGODB_URI;
  if (!uri) throw new Error('MONGODB_URI is required');
  await mongoose.connect(uri);
  const port = Number(process.env.PORT) || 5000;
  app.listen(port, () => console.log(`QUIZMANAGER API listening on http://localhost:${port}`));
}
start().catch(error => { console.error(error); process.exit(1); });

export default app;
