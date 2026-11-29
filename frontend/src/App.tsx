import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { BrowserRouter, Link, Navigate, Route, Routes, useNavigate, useParams } from 'react-router-dom';
import axios from 'axios';
import { motion } from 'framer-motion';
import { BarChart3, Brain, ChevronRight, Clock3, Code2, Crown, Database, Globe2, GraduationCap, History as HistoryIcon, LockKeyhole, LogOut, Network, Settings, ShieldCheck, Sparkles, Trophy, UserRound } from 'lucide-react';
import { Toaster, toast } from 'react-hot-toast';
import { Area, AreaChart, Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';

axios.defaults.baseURL = (import.meta.env.VITE_API_URL as string | undefined)?.replace(/\/$/, '') || '';
axios.defaults.withCredentials = true;

type User = { id: string; username: string; email: string; createdAt: string };
type AuthContextType = { user: User | null; loading: boolean; refresh: () => Promise<void>; logout: () => Promise<void> };
const AuthContext = createContext<AuthContextType>(null!);
const useAuth = () => useContext(AuthContext);

export const categories = [
  ['Programming', Code2, 'Algorithms, languages, syntax, and core programming concepts'],
  ['Web Development', Globe2, 'HTML, CSS, JavaScript, APIs, and modern web frameworks'],
  ['Cybersecurity', ShieldCheck, 'Threats, cryptography, firewalls, and secure design'],
  ['Database Management', Database, 'SQL, modeling, transactions, and data architecture'],
  ['General Knowledge', Brain, 'Science, history, culture, geography, and current affairs'],
  ['Aptitude and Reasoning', Sparkles, 'Logic, numerics, patterns, and verbal reasoning'],
  ['Operating Systems', Settings, 'Processes, memory, concurrency, and file systems'],
  ['Computer Networks', Network, 'Protocols, routing, addressing, and network security']
] as const;

function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const refresh = async () => {
    try { const { data } = await axios.get('/api/auth/me'); setUser(data.data); }
    catch { setUser(null); }
    finally { setLoading(false); }
  };
  const logout = async () => {
    try { await axios.post('/api/auth/logout'); }
    finally { setUser(null); }
  };
  useEffect(() => { refresh(); }, []);
  return <AuthContext.Provider value={{ user, loading, refresh, logout }}>{children}</AuthContext.Provider>;
}

function Protected({ children }: { children: ReactNode }) {
  const { user, loading } = useAuth();
  if (loading) return <div className="loading">Loading QUIZMANAGER...</div>;
  return user ? children : <Navigate to="/login" replace />;
}

function Logo() {
  return <Link to="/" className="logo"><span className="logo-mark"><Brain size={22} /></span><span>QUIZ<span>MANAGER</span></span></Link>;
}

function Layout({ children }: { children: ReactNode }) {
  const { user, logout } = useAuth();
  return <><header className="nav"><Logo /><nav>
    <Link to="/">Home</Link><Link to="/about">About</Link>
    {user ? <><Link to="/dashboard">Dashboard</Link><Link to="/categories">Quizzes</Link><Link to="/history">History</Link><Link to="/profile">Profile</Link><button className="icon-button" title="Log out" onClick={logout}><LogOut size={18} /></button></> : <><Link to="/login">Login</Link><Link className="nav-cta" to="/register">Get started</Link></>}
  </nav></header><main>{children}</main><footer><Logo /><p>Test Faster. Learn Smarter.</p><p>© 2026 QUIZMANAGER</p></footer></>;
}

function HomePage() {
  return <div>
    <section className="hero-section">
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="hero-copy">
        <div className="eyebrow"><Sparkles size={15} /> Learn. Challenge. Excel.</div>
        <h1>Challenge Your Mind.<br/><span>Unlock Your Potential.</span></h1>
        <p>Master essential subjects through focused quizzes, instant feedback, and meaningful progress analytics.</p>
        <div className="button-row"><Link className="primary-button" to="/categories">Start Learning <ChevronRight size={18}/></Link><Link className="secondary-button" to="/about">Explore QUIZMANAGER</Link></div>
      </motion.div>
      <motion.div className="hero-orbit" initial={{ scale: .8, opacity: 0 }} animate={{ scale: 1, opacity: 1 }}>
        <div className="orbit-ring ring-one"/><div className="orbit-ring ring-two"/>
        <div className="brain-core"><Brain size={76}/></div>
        <div className="float-card c1"><Trophy/> 240 questions</div><div className="float-card c2"><GraduationCap/> 8 categories</div>
      </motion.div>
    </section>
    <section className="section"><div className="section-heading"><p>Built for better learning</p><h2>Everything you need to grow</h2></div>
      <div className="feature-grid">{[[Trophy,'Track mastery','Measure every attempt and improve with clear insights'],[Clock3,'Challenge yourself','Timed quizzes keep each learning session focused'],[BarChart3,'See your progress','Real analytics turn practice into visible growth']].map(([Icon,title,text]: any)=><div className="feature-card" key={title}><Icon/><h3>{title}</h3><p>{text}</p></div>)}</div>
    </section>
    <section className="section"><div className="section-heading"><p>Explore subjects</p><h2>Popular categories</h2></div><div className="category-preview">{categories.map(([name,Icon]) => <Link to="/categories" className="mini-category" key={name}><Icon/><span>{name}</span><ChevronRight/></Link>)}</div></section>
  </div>;
}

function AuthPage({ register = false }: { register?: boolean }) {
  const { refresh } = useAuth(); const navigate = useNavigate(); const [busy, setBusy] = useState(false);
  const submit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault(); setBusy(true);
    const form = new FormData(event.currentTarget);
    const body = Object.fromEntries(form.entries());
    try { await axios.post(register ? '/api/auth/register' : '/api/auth/login', body); await refresh(); toast.success(register ? 'Welcome to QUIZMANAGER!' : 'Welcome back!'); navigate('/dashboard'); }
    catch (error: any) { toast.error(error.response?.data?.error || 'Unable to continue'); }
    finally { setBusy(false); }
  };
  return <div className="auth-shell"><motion.form className="auth-card" onSubmit={submit} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}>
    <div className="auth-icon"><Brain/></div><h1>{register ? 'Create your account' : 'Welcome back'}</h1><p>{register ? 'Start your learning journey today.' : 'Continue building your knowledge.'}</p>
    {register && <label>Username<input name="username" minLength={3} required placeholder="Alex Learner"/></label>}
    <label>Email<input name="email" type="email" required placeholder="you@example.com"/></label>
    <label>Password<input name="password" type="password" minLength={8} required placeholder="••••••••"/></label>
    {register && <label>Confirm password<input name="confirmPassword" type="password" minLength={8} required placeholder="••••••••"/></label>}
    <button className="primary-button wide" disabled={busy}>{busy ? 'Please wait...' : register ? 'Create account' : 'Sign in'}</button>
    <p className="auth-switch">{register ? 'Already have an account?' : 'New to QUIZMANAGER?'} <Link to={register ? '/login' : '/register'}>{register ? 'Sign in' : 'Create account'}</Link></p>
  </motion.form></div>;
}

function Categories() {
  const [quizzes, setQuizzes] = useState<any[]>([]);
  useEffect(() => { axios.get('/api/quizzes').then(r => setQuizzes(r.data.data.items)).catch(() => toast.error('Could not load quizzes')); }, []);
  return <div className="page"><div className="page-heading"><p>Choose your challenge</p><h1>Quiz Categories</h1></div><div className="category-grid">{categories.map(([name,Icon,description]) => {
    const available = quizzes.filter(q => q.category === name);
    return <motion.article className="category-card" whileHover={{ y: -6 }} key={name}><div className="category-icon"><Icon/></div><h2>{name}</h2><p>{description}</p><div className="difficulty-list">{['Easy','Moderate','Difficult'].map(difficulty => {
      const quiz = available.find(q => q.difficulty === difficulty);
      return quiz ? <Link to={`/quiz/${quiz._id}`} key={difficulty}><span>{difficulty}</span><b>10 questions <ChevronRight size={16}/></b></Link> : <div className="disabled-row" key={difficulty}><span>{difficulty}</span><b>Seed required</b></div>;
    })}</div></motion.article>;
  })}</div></div>;
}

function QuizPage() {
  const { id } = useParams(); const navigate = useNavigate();
  const [payload,setPayload]=useState<any>(null); const [index,setIndex]=useState(0); const [answers,setAnswers]=useState<Record<string,string>>({}); const [seconds,setSeconds]=useState(900); const [submitting,setSubmitting]=useState(false);
  useEffect(() => { axios.get(`/api/quizzes/${id}/questions`).then(r=>setPayload(r.data.data)).catch(e=>toast.error(e.response?.data?.error || 'Unable to start quiz')); }, [id]);
  useEffect(() => { if (!payload) return; const timer=setInterval(()=>setSeconds(s=>Math.max(0,s-1)),1000); return ()=>clearInterval(timer); }, [payload]);
  useEffect(() => { if (payload && seconds===0) submit(true); }, [seconds]);
  const submit = async (automatic=false) => {
    if (!payload || submitting) return;
    if (!automatic && !window.confirm('Submit this quiz now?')) return;
    setSubmitting(true);
    try { const body={answers:Object.entries(answers).map(([questionId,selectedAnswer])=>({questionId,selectedAnswer})),timeTakenSeconds:900-seconds}; const r=await axios.post(`/api/quizzes/${id}/submit`,body); navigate(`/results/${r.data.data.id}`,{state:r.data.data}); }
    catch(e:any){toast.error(e.response?.data?.error || 'Submission failed');}
    finally{setSubmitting(false);}
  };
  if (!payload) return <div className="loading">Preparing your challenge...</div>;
  const question=payload.questions[index];
  return <div className="quiz-shell"><div className="quiz-top"><div><p>{payload.quiz.category} · {payload.quiz.difficulty}</p><h1>{payload.quiz.title}</h1></div><div className={seconds<60?'timer danger':'timer'}><Clock3/> {Math.floor(seconds/60)}:{String(seconds%60).padStart(2,'0')}</div></div>
    <div className="quiz-layout"><aside className="question-nav">{payload.questions.map((q:any,i:number)=><button key={q.id} onClick={()=>setIndex(i)} className={`${i===index?'active':''} ${answers[q.id]?'answered':''}`}>{i+1}</button>)}</aside>
      <section className="question-card"><div className="progress"><span style={{width:`${((index+1)/payload.questions.length)*100}%`}}/></div><p>Question {index+1} of {payload.questions.length}</p><h2>{question.questionText}</h2><div className="options">{question.options.map((option:string)=><button key={option} className={answers[question.id]===option?'selected':''} onClick={()=>setAnswers(a=>({...a,[question.id]:option}))}><span>{String.fromCharCode(65+question.options.indexOf(option))}</span>{option}</button>)}</div>
      <div className="quiz-actions"><button className="secondary-button" disabled={index===0} onClick={()=>setIndex(i=>i-1)}>Previous</button>{index<payload.questions.length-1?<button className="primary-button" onClick={()=>setIndex(i=>i+1)}>Next <ChevronRight/></button>:<button className="primary-button" disabled={submitting} onClick={()=>submit(false)}>{submitting?'Submitting...':'Submit quiz'}</button>}</div></section></div></div>;
}

function Results() {
  const { id }=useParams(); const [result,setResult]=useState<any>(null);
  useEffect(()=>{axios.get(`/api/results/${id}`).then(r=>setResult(r.data.data)).catch(()=>toast.error('Unable to load result'));},[id]);
  if(!result)return <div className="loading">Calculating performance...</div>;
  return <div className="page result-page"><div className="score-hero"><div className={`score-ring ${result.percentage>=60?'passed':''}`}><strong>{result.percentage}%</strong><span>{result.percentage>=60?'Passed':'Keep practicing'}</span></div><h1>{result.percentage>=60?'Excellent work!':'Every attempt makes you stronger.'}</h1><div className="result-stats"><div><b>{result.score}</b><span>Correct</span></div><div><b>{result.totalQuestions-result.score}</b><span>Incorrect</span></div><div><b>{result.timeTakenSeconds}s</b><span>Time</span></div></div><div className="button-row"><Link className="primary-button" to="/categories">Retry quiz</Link><Link className="secondary-button" to="/history">View history</Link></div></div>
    <div className="review-list"><h2>Answer review</h2>{result.answers.map((a:any,i:number)=><div className={`review-item ${a.isCorrect?'correct':'wrong'}`} key={i}><div><b>Question {i+1}</b><span>{a.isCorrect?'Correct':'Incorrect'}</span></div><p><strong>Your answer:</strong> {a.selectedAnswer}</p>{!a.isCorrect&&<p><strong>Correct answer:</strong> {a.correctAnswer}</p>}<p className="explanation">{a.explanation}</p></div>)}</div></div>;
}

function Dashboard() {
  const [data,setData]=useState<any>(null); useEffect(()=>{axios.get('/api/users/dashboard-stats').then(r=>setData(r.data.data)).catch(()=>toast.error('Unable to load analytics'));},[]);
  if(!data)return <div className="loading">Building your dashboard...</div>;
  return <div className="page"><div className="page-heading"><p>Your learning hub</p><h1>Welcome back, {data.username}</h1></div><div className="stat-grid">{[[Trophy,data.totalCompleted,'Completed quizzes'],[Brain,data.totalQuizzes,'Available quizzes'],[BarChart3,`${data.averagePercentage}%`,'Average score'],[Crown,`${data.highestPercentage}%`,'Highest score']].map(([Icon,value,label]:any)=><div className="stat-card" key={label}><Icon/><div><strong>{value}</strong><span>{label}</span></div></div>)}</div>
    <div className="chart-grid"><section><h2>Weekly performance</h2><div className="chart"><ResponsiveContainer><AreaChart data={data.weeklyPerformance}><defs><linearGradient id="violet" x1="0" y1="0" x2="0" y2="1"><stop offset="5%" stopColor="#8B5CF6" stopOpacity={.8}/><stop offset="95%" stopColor="#8B5CF6" stopOpacity={0}/></linearGradient></defs><CartesianGrid stroke="#29304d" strokeDasharray="4 4"/><XAxis dataKey="date" stroke="#94A3B8"/><YAxis stroke="#94A3B8"/><Tooltip/><Area type="monotone" dataKey="score" stroke="#A78BFA" fill="url(#violet)"/></AreaChart></ResponsiveContainer></div></section>
    <section><h2>Category performance</h2><div className="chart"><ResponsiveContainer><BarChart data={data.categoryPerformance}><CartesianGrid stroke="#29304d" strokeDasharray="4 4"/><XAxis dataKey="name" hide/><YAxis stroke="#94A3B8"/><Tooltip/><Bar dataKey="value" fill="#22D3EE" radius={[6,6,0,0]}/></BarChart></ResponsiveContainer></div></section></div>
    <section className="progress-section"><h2>Learning progress</h2><div className="progress-bar"><span style={{width:`${data.learningProgress}%`}}/></div><p>{data.learningProgress}% of available quizzes explored</p></section></div>;
}

function History() {
  const [data,setData]=useState<any>(null); const [filters,setFilters]=useState({category:'',difficulty:'',sort:'newest',page:1});
  useEffect(()=>{axios.get('/api/results/my-results',{params:{...filters,limit:10}}).then(r=>setData(r.data.data)).catch(()=>toast.error('Unable to load history'));},[filters]);
  return <div className="page"><div className="page-heading"><p>Review your journey</p><h1>Quiz History</h1></div><div className="filters"><select value={filters.category} onChange={e=>setFilters(f=>({...f,category:e.target.value,page:1}))}><option value="">All categories</option>{categories.map(c=><option key={c[0]}>{c[0]}</option>)}</select><select value={filters.difficulty} onChange={e=>setFilters(f=>({...f,difficulty:e.target.value,page:1}))}><option value="">All difficulties</option><option>Easy</option><option>Moderate</option><option>Difficult</option></select><select value={filters.sort} onChange={e=>setFilters(f=>({...f,sort:e.target.value,page:1}))}><option value="newest">Newest</option><option value="score">Highest score</option></select></div>
    {!data?<div className="loading">Loading history...</div>:!data.items.length?<div className="empty-state"><HistoryIcon/><h2>No quiz attempts yet</h2><p>Complete your first challenge to begin your history.</p><Link className="primary-button" to="/categories">Choose a quiz</Link></div>:<><div className="history-table"><div className="table-head"><span>Quiz</span><span>Category</span><span>Score</span><span>Status</span><span>Date</span><span/></div>{data.items.map((r:any)=><div className="table-row" key={r._id}><b>{r.quizId?.title || 'Quiz'}</b><span>{r.category}</span><span>{r.percentage}%</span><span className={r.percentage>=60?'pass':'fail'}>{r.percentage>=60?'Passed':'Failed'}</span><span>{new Date(r.completedAt).toLocaleDateString()}</span><Link to={`/results/${r._id}`}>View</Link></div>)}</div><div className="pagination"><button disabled={filters.page===1} onClick={()=>setFilters(f=>({...f,page:f.page-1}))}>Previous</button><span>{data.pagination.page} / {Math.max(data.pagination.pages,1)}</span><button disabled={filters.page>=data.pagination.pages} onClick={()=>setFilters(f=>({...f,page:f.page+1}))}>Next</button></div></>}</div>;
}

function Profile() {
  const [profile,setProfile]=useState<any>(null); const [username,setUsername]=useState('');
  useEffect(()=>{axios.get('/api/users/profile').then(r=>{setProfile(r.data.data);setUsername(r.data.data.username)}).catch(()=>toast.error('Unable to load profile'));},[]);
  const update=async()=>{try{const r=await axios.put('/api/users/profile',{username});setProfile(r.data.data);toast.success('Profile updated')}catch(e:any){toast.error(e.response?.data?.error||'Update failed')}};
  if(!profile)return <div className="loading">Loading profile...</div>;
  return <div className="page profile-page"><div className="profile-card"><div className="profile-avatar"><UserRound/></div><label>Username<input value={username} onChange={e=>setUsername(e.target.value)} minLength={3}/></label><p>{profile.email}</p><p>Member since {new Date(profile.createdAt).toLocaleDateString()}</p><button className="primary-button" onClick={update}>Update profile</button></div><div className="profile-stats"><div><b>{profile.totalAttempts}</b><span>Total attempts</span></div><div><b>{profile.completedQuizzes}</b><span>Completed quizzes</span></div><div><b>{profile.averageScore}%</b><span>Average score</span></div><div><b>{profile.highestScore}%</b><span>Highest score</span></div><div><b>{profile.easyPerformance}%</b><span>Easy</span></div><div><b>{profile.moderatePerformance}%</b><span>Moderate</span></div><div><b>{profile.difficultPerformance}%</b><span>Difficult</span></div></div></div>;
}

function About() {
  return <div className="page about-page"><div className="about-hero"><div><p className="eyebrow">About QUIZMANAGER</p><h1>Learning designed for momentum.</h1><p>QUIZMANAGER turns focused practice into measurable progress through carefully structured quizzes and clear, honest feedback.</p></div><div className="about-mark"><Brain/></div></div><section><h2>What is QUIZMANAGER?</h2><p>QUIZMANAGER is a modern quiz platform covering eight essential technology and knowledge areas across three difficulty levels.</p></section><section className="about-grid"><div><h2>Our mission</h2><p>Make deliberate learning accessible, engaging, and rewarding for every curious mind.</p></div><div><h2>Our vision</h2><p>A learning community where consistent practice builds confidence and opens new opportunities.</p></div></section><section><h2>What you get</h2><div className="feature-grid"><div className="feature-card"><LockKeyhole/><h3>Secure progress</h3><p>Server-calculated scores and private attempt history.</p></div><div className="feature-card"><BarChart3/><h3>Real analytics</h3><p>Understand strengths and identify areas to improve.</p></div><div className="feature-card"><Crown/><h3>Three levels</h3><p>Build fundamentals before tackling advanced challenges.</p></div></div></section></div>;
}

function App() {
  return <BrowserRouter><AuthProvider><Layout><Routes>
    <Route path="/" element={<HomePage/>}/><Route path="/about" element={<About/>}/><Route path="/login" element={<AuthPage/>}/><Route path="/register" element={<AuthPage register/>}/>
    <Route path="/dashboard" element={<Protected><Dashboard/></Protected>}/><Route path="/categories" element={<Protected><Categories/></Protected>}/><Route path="/quiz/:id" element={<Protected><QuizPage/></Protected>}/><Route path="/results/:id" element={<Protected><Results/></Protected>}/><Route path="/history" element={<Protected><History/></Protected>}/><Route path="/profile" element={<Protected><Profile/></Protected>}/><Route path="*" element={<Navigate to="/"/>}/>
  </Routes></Layout><Toaster position="top-right"/></AuthProvider></BrowserRouter>;
}
export default App;
