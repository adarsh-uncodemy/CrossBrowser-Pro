import { useCallback, useEffect, useState } from 'react';
import { useNavigate, useOutletContext } from 'react-router-dom';
import { AlertCircle, ArrowUpRight, Bug, Filter, Search, ShieldAlert, XCircle } from 'lucide-react';
import { api, getError } from '../api.js';
import EmptyState from '../components/EmptyState.jsx';

export default function IssuesPage() {
  const { notify } = useOutletContext(); const navigate = useNavigate();
  const [issues, setIssues] = useState([]); const [loading, setLoading] = useState(true); const [search, setSearch] = useState(''); const [severity, setSeverity] = useState('all');
  const load = useCallback(async () => { try { const { data } = await api.get('/analytics/issues'); setIssues(data.issues); } catch (error) { notify(getError(error), 'error'); } finally { setLoading(false); } }, [notify]);
  useEffect(() => { load(); }, [load]);
  const filtered = issues.filter((issue) => (severity === 'all' || issue.status === severity) && `${issue.title} ${issue.message} ${issue.projectName} ${issue.browser} ${issue.category}`.toLowerCase().includes(search.toLowerCase()));
  return <div className="page-stack"><div className="page-heading"><div><div className="eyebrow"><span/> QUALITY TRIAGE</div><h1>Issues & failures</h1><p>Review failed assertions gathered from your latest test sessions.</p></div><div className="issue-count-badge"><Bug size={16}/>{issues.length} detected</div></div>
    <div className="issue-summary-banner"><div className="issue-summary-icon"><ShieldAlert size={21}/></div><div><b>Turn signals into fixes.</b><p>Each issue links back to the browser execution and test report that detected it. Review the evidence before classifying a failure as a product bug.</p></div></div>
    <div className="list-toolbar"><div className="search-field"><Search size={17}/><input placeholder="Search failures, projects or browsers…" value={search} onChange={(e) => setSearch(e.target.value)}/></div><div className="filter-wrap"><Filter size={15}/><select value={severity} onChange={(e) => setSeverity(e.target.value)}><option value="all">All failures</option><option value="failed">Failed</option><option value="error">Execution errors</option></select></div></div>
    {loading ? <div className="loading-card">Gathering issue history…</div> : filtered.length ? <div className="issue-list">{filtered.map((issue) => <article className="issue-card panel" key={issue.id}><div className={`issue-status-icon ${issue.status === 'error' ? 'issue-error' : ''}`}><AlertCircle size={18}/></div><div className="issue-content"><div className="issue-title-row"><h3>{issue.title}</h3><span className={`result-state result-state-${issue.status}`}>{issue.status}</span></div><p>{issue.message || 'The automated check did not pass.'}</p><div className="issue-meta"><span><b>{issue.projectName}</b></span><span>{issue.browser} / {issue.device}</span><span>{issue.category}</span><span>{new Date(issue.createdAt).toLocaleDateString()}</span></div></div><button className="icon-button issue-open" onClick={() => navigate(`/runs/${issue.runId}`)} title="Open related report"><ArrowUpRight size={17}/></button></article>)}</div> : <EmptyState title={search || severity !== 'all' ? 'No matching issues' : 'No failures detected'} description={search || severity !== 'all' ? 'Try a different search or filter.' : 'Once your test runs execute, any failed checks will be collected here for triage.'} action={<button className="btn btn-secondary" onClick={() => navigate('/runs')}>Review test runs</button>}/>}
  </div>;
}
