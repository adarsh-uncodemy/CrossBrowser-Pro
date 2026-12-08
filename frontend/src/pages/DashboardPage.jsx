import { useCallback, useEffect, useState } from 'react';
import { useNavigate, useOutletContext } from 'react-router-dom';
import { Activity, ArrowDownRight, ArrowRight, ArrowUpRight, Bug, CheckCircle2, Clock3, Code2, FlaskConical, FolderKanban, Gauge, Globe2, Plus, Radar, RefreshCw, Sparkles, Zap ,Play } from 'lucide-react';
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { api, getError } from '../api.js';
import StatusBadge from '../components/StatusBadge.jsx';
import EmptyState from '../components/EmptyState.jsx';
import ProjectModal from '../components/ProjectModal.jsx';
import NewRunModal from '../components/NewRunModal.jsx';

const shortDate = (value) => value ? new Date(value).toLocaleDateString(undefined, { month: 'short', day: 'numeric' }) : '—';
const shortTime = (value) => value ? new Date(value).toLocaleString(undefined, { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' }) : '—';

export default function DashboardPage() {
  const { notify } = useOutletContext();
  const navigate = useNavigate();
  const [overview, setOverview] = useState(null);
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [projectModal, setProjectModal] = useState(false);
  const [runModal, setRunModal] = useState(false);

  const load = useCallback(async () => {
    try {
      const [overviewRes, projectRes] = await Promise.all([api.get('/analytics/overview'), api.get('/projects')]);
      setOverview(overviewRes.data.overview); setProjects(projectRes.data.projects);
    } catch (error) { notify(getError(error), 'error'); }
    finally { setLoading(false); }
  }, [notify]);
  useEffect(() => { load(); }, [load]);
  const recentRuns = overview?.recentRuns || [];
  const trend = Array.from({ length: 7 }, (_, index) => {
    const date = new Date(); date.setDate(date.getDate() - (6 - index));
    const dateKey = date.toDateString();
    const total = recentRuns.filter((run) => new Date(run.createdAt).toDateString() === dateKey).length;
    const passed = recentRuns.filter((run) => new Date(run.createdAt).toDateString() === dateKey && run.status === 'passed').length;
    return { day: date.toLocaleDateString(undefined, { weekday: 'short' }), runs: total, passed };
  });
  const chartHasData = trend.some((point) => point.runs > 0);

  return <div className="page-stack">
    <div className="page-heading dashboard-heading"><div><div className="eyebrow"><span/> YOUR QUALITY COMMAND CENTER</div><h1>Good work starts with <span>confidence.</span></h1><p>Monitor browser health, launch checks and keep every release on track.</p></div><div className="heading-actions"><button className="btn btn-secondary" onClick={() => setProjectModal(true)}><Plus size={16}/> New project</button><button className="btn btn-primary" onClick={() => projects.length ? setRunModal(true) : setProjectModal(true)}><FlaskConical size={16}/> Run a test</button></div></div>
    <div className="insight-banner"><div className="insight-icon"><Radar size={22}/></div><div><b>Your browser coverage, in one place.</b><p>Run the same checks against Chromium, Firefox and WebKit to uncover issues before release.</p></div><button onClick={() => navigate('/projects')}>Explore projects <ArrowUpRight size={15}/></button><div className="banner-glow"/></div>
    <div className="stats-grid">
      <StatCard label="Total projects" value={overview?.projects ?? '—'} icon={FolderKanban} tone="violet" note="Websites in your workspace" loading={loading}/>
      <StatCard label="Test executions" value={overview?.totalRuns ?? '—'} icon={Activity} tone="blue" note="All test sessions" loading={loading}/>
      <StatCard label="Checks passed" value={overview?.passed ?? '—'} icon={CheckCircle2} tone="green" note={`${overview?.successRate ?? 0}% success rate`} loading={loading}/>
      <StatCard label="Failed checks" value={overview?.failed ?? '—'} icon={Bug} tone="orange" note="Issues to review" loading={loading}/>
    </div>
    <div className="dashboard-grid">
      <section className="panel chart-panel"><div className="panel-heading"><div><div className="panel-overline">ACTIVITY</div><h2>Testing pulse</h2><p>Your latest test activity across the workspace.</p></div><span className="subtle-chip"><span className="live-dot"/> Last 7 days</span></div>
        {loading ? <div className="chart-placeholder"/> : chartHasData ? <div className="chart-wrap"><ResponsiveContainer width="100%" height="100%"><AreaChart data={trend} margin={{ top: 12, right: 8, left: -18, bottom: 0 }}><defs><linearGradient id="runGradient" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#7567f8" stopOpacity={0.22}/><stop offset="100%" stopColor="#7567f8" stopOpacity={0}/></linearGradient></defs><CartesianGrid strokeDasharray="3 5" vertical={false} stroke="#e9edf5"/><XAxis dataKey="day" axisLine={false} tickLine={false} tick={{ fill: '#94a0b5', fontSize: 11 }}/><YAxis allowDecimals={false} axisLine={false} tickLine={false} tick={{ fill: '#94a0b5', fontSize: 11 }}/><Tooltip contentStyle={{ border: '1px solid #e8eaf3', borderRadius: 12, boxShadow: '0 8px 28px #1a25401a', fontSize: 12 }} /><Area type="monotone" dataKey="runs" stroke="#7567f8" strokeWidth={2.5} fill="url(#runGradient)" activeDot={{ r: 5, strokeWidth: 0 }}/></AreaChart></ResponsiveContainer></div> : <div className="chart-empty"><div className="chart-empty-icon"><Activity size={22}/></div><b>Your activity will appear here</b><span>Run your first test to start building a quality trend.</span><button className="text-button" onClick={() => projects.length ? setRunModal(true) : setProjectModal(true)}>Get started <ArrowRight size={14}/></button></div>}
      </section>
      <section className="panel coverage-panel"><div className="panel-heading"><div><div className="panel-overline">COVERAGE</div><h2>Supported browser engines</h2><p>Three engines. One consistent view.</p></div><div className="coverage-orb"><Globe2 size={20}/></div></div><div className="browser-coverage-list"><BrowserLine name="Chromium" code="CH" color="chrome" description="Chrome · Edge"/><BrowserLine name="Firefox" code="FF" color="firefox" description="Mozilla engine"/><BrowserLine name="WebKit" code="WK" color="webkit" description="Safari engine"/></div><div className="coverage-footer"><span><CheckCircle2 size={14}/> Playwright supported</span><span>Browser engines</span></div></section>
    </div>
    <div className="lower-grid"><section className="panel recent-panel"><div className="panel-heading panel-heading-inline"><div><div className="panel-overline">LATEST ACTIVITY</div><h2>Recent test runs</h2></div><button className="text-button" onClick={() => navigate('/runs')}>View all <ArrowRight size={14}/></button></div>
      {recentRuns.length ? <div className="table-scroll"><table className="data-table"><thead><tr><th>PROJECT</th><th>STATUS</th><th>CHECKS</th><th>DATE</th><th/></tr></thead><tbody>{recentRuns.slice(0, 5).map((run) => <tr key={run._id} onClick={() => navigate(`/runs/${run._id}`)} className="clickable-row"><td><div className="table-project"><div className="mini-project-icon"><Globe2 size={15}/></div><div><b>{run.projectName}</b><small>{run.targetUrl?.replace(/^https?:\/\//, '').split('/')[0]}</small></div></div></td><td><StatusBadge status={run.status}/></td><td><span className="tabular">{run.summary?.passed || 0}<span className="muted"> / {run.summary?.total || 0}</span></span></td><td className="muted">{shortDate(run.createdAt)}</td><td><ArrowUpRight size={15} className="row-arrow"/></td></tr>)}</tbody></table></div> : <EmptyState title="No test runs yet" description="Your first browser test will show up here." action={<button className="btn btn-secondary btn-sm" onClick={() => projects.length ? setRunModal(true) : setProjectModal(true)}><Play size={14}/> Start first test</button>}/>}
    </section><section className="panel projects-mini-panel"><div className="panel-heading panel-heading-inline"><div><div className="panel-overline">YOUR WEBSITES</div><h2>Projects</h2></div><button className="icon-button" onClick={() => navigate('/projects')} aria-label="View projects"><ArrowUpRight size={17}/></button></div>{projects.length ? <div className="mini-project-list">{projects.slice(0, 4).map((project) => <div className="mini-project-row" key={project._id}><div className="mini-project-icon"><Globe2 size={15}/></div><div className="mini-project-copy"><b>{project.name}</b><small>{project.url.replace(/^https?:\/\//, '').split('/')[0]}</small></div><span className={`env-dot env-${project.environment}`}/></div>)}</div> : <EmptyState title="No projects added" description="Add a website to start testing." action={<button className="text-button" onClick={() => setProjectModal(true)}>Add a project <ArrowRight size={14}/></button>}/>}<button className="add-project-link" onClick={() => setProjectModal(true)}><Plus size={15}/> Add another project</button></section></div>
    {projectModal && <ProjectModal onClose={() => setProjectModal(false)} onSaved={load} notify={notify}/>}
    {runModal && <NewRunModal projects={projects} onClose={() => setRunModal(false)} onCreated={(run) => { navigate(`/runs/${run._id}`); load(); }} notify={notify}/>}
  </div>;
}
function StatCard({ label, value, icon: Icon, tone, note, loading }) { return <div className={`stat-card stat-${tone}`}><div className="stat-top"><div className="stat-icon"><Icon size={19}/></div><span className="stat-sparkline"><Activity size={15}/></span></div><div className="stat-value">{loading ? <span className="skeleton skeleton-number"/> : value}</div><div className="stat-label">{label}</div><div className="stat-note">{note}</div></div>; }
function BrowserLine({ name, code, color, description }) { return <div className="browser-line"><div className={`browser-monogram ${color}`}>{code}</div><div className="browser-line-copy"><b>{name}</b><small>{description}</small></div><span className="ready-label"><span/> Supported</span></div>; }
