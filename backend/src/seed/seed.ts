import 'dotenv/config';
import mongoose from 'mongoose';
import { Quiz } from '../models.js';

const categories = [
  ['Programming', 'Core concepts, syntax, algorithms, and software fundamentals'],
  ['Web Development', 'HTML, CSS, JavaScript, APIs, and web frameworks'],
  ['Cybersecurity', 'Security principles, threats, defense, and cryptography'],
  ['Database Management', 'Relational databases, SQL, modeling, and transactions'],
  ['General Knowledge', 'Science, history, geography, culture, and current affairs'],
  ['Aptitude and Reasoning', 'Logic, numerics, verbal reasoning, and patterns'],
  ['Operating Systems', 'Processes, memory, filesystems, and concurrency'],
  ['Computer Networks', 'Protocols, addressing, routing, and network security']
] as const;
const difficulties = ['Easy', 'Moderate', 'Difficult'] as const;

const facts: Record<string, string[]> = {
  'Programming': ['A variable stores data', 'A function encapsulates reusable logic', 'A loop repeats work', 'An array holds ordered values', 'A class defines an object blueprint', 'Recursion calls itself', 'A stack follows LIFO', 'A queue follows FIFO', 'Big O describes growth', 'A compiler translates source code'],
  'Web Development': ['HTML describes page structure', 'CSS describes presentation', 'HTTP transports web resources', 'JavaScript enables browser behavior', 'A REST API exposes resources', 'The DOM represents a document', 'A cookie persists small browser data', 'Flexbox lays out one dimension', 'A media query enables responsiveness', 'HTTPS encrypts HTTP traffic'],
  'Cybersecurity': ['A firewall filters traffic', 'Encryption protects confidentiality', 'A phishing email deceives recipients', 'Multi-factor authentication uses factors', 'A vulnerability is a weakness', 'Malware is malicious software', 'A hash verifies integrity', 'Access control limits permissions', 'A VPN creates an encrypted tunnel', 'A vulnerability scan discovers weaknesses'],
  'Database Management': ['SQL queries relational data', 'A primary key uniquely identifies rows', 'A foreign key references another table', 'A transaction provides atomic changes', 'An index speeds lookups', 'A join combines related tables', 'Normalization reduces redundancy', 'ACID describes transaction guarantees', 'A view is a stored query', 'A clustered index determines row order'],
  'General Knowledge': ['The sun is a star', 'Water freezes at zero Celsius', 'Earth has one natural satellite', 'Plants perform photosynthesis', 'A decade has ten years', 'The largest ocean is Pacific', 'DNA carries genetic information', 'A triangle has three sides', 'The capital of Japan is Tokyo', 'A leap year has 366 days'],
  'Aptitude and Reasoning': ['Odd numbers end in 1, 3, 5, 7, or 9', 'The average equals sum divided by count', 'Even numbers are divisible by two', 'A square has four equal sides', 'The next prime after 7 is 11', 'A percentage is per hundred', 'Opposite angles may form pairs', 'A ratio compares quantities', 'Perimeter is boundary length', 'Area measures surface extent'],
  'Operating Systems': ['A process is an executing program', 'A thread is lightweight execution', 'Virtual memory extends physical memory', 'A semaphore synchronizes processes', 'Deadlock is circular waiting', 'A scheduler selects processes', 'A filesystem organizes storage', 'Paging divides memory', 'A page fault requests a missing page', 'Kernel mode has privileged access'],
  'Computer Networks': ['TCP provides reliable delivery', 'UDP provides lightweight delivery', 'An IP address identifies a host', 'DNS resolves names', 'HTTP uses port 80', 'HTTPS uses port 443', 'A router forwards packets', 'A subnet divides networks', 'A MAC address identifies interfaces', 'TLS encrypts network traffic']
};

async function seed() {
  const uri = process.env.MONGODB_URI;
  if (!uri) throw new Error('MONGODB_URI is required');
  await mongoose.connect(uri);
  let inserted = 0;
  for (const [category, description] of categories) {
    for (const difficulty of difficulties) {
      const questions = facts[category].map((fact, i) => ({
        questionText: `${category} ${difficulty} question ${i + 1}: ${fact}?`,
        options: [fact, `Unrelated claim ${i + 1}`, `Incorrect definition ${i + 1}`, `Opposite concept ${i + 1}`],
        correctAnswer: fact,
        explanation: `${fact}. This is the core concept expected for this ${difficulty.toLowerCase()} ${category} question.`
      }));
      const existing = await Quiz.findOne({ category, difficulty });
      if (!existing) {
        await Quiz.create({ title: `${category} - ${difficulty}`, category, difficulty, description, questions });
        inserted += 10;
      }
    }
  }
  console.log(`Seed complete: ${inserted} questions inserted across ${inserted ? '24' : '0'} quizzes.`);
  await mongoose.disconnect();
}
seed().catch(async error => { console.error(error); await mongoose.disconnect(); process.exit(1); });
