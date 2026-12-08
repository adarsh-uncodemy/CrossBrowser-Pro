import { useCallback, useEffect, useState } from 'react';
import { useNavigate, useOutletContext } from 'react-router-dom';
import { ArrowUpRight, ExternalLink, Globe2, MoreHorizontal, Pencil, Plus, RefreshCw, Search, Trash2 } from 'lucide-react';
import { api, getError } from '../api.js';
import ProjectModal from '../components/ProjectModal.jsx';
import NewRunModal from '../components/NewRunModal.jsx';
import EmptyState from '../components/EmptyState.jsx';

export default function ProjectsPage() {
  const { notify } = useOutletContext(); const navigate = useNavigate();
  const [projects, setProjects] = useState([]); const [loading, setLoading] = useState(true); const [query, setQuery] = useState('');
  const [modalProject, setModalProject] = useState(null); const [showCreate, setShowCreate] = useState(false); const [runProject, setRunProject] = useState(null);
  const load = useCallback(async () => { try { const { data } = await api.get('/projects'); setProjects(data.projects); } catch (error) { notify(getError(error), 'error'); } finally { setLoading(false); } }, [notify]);
  useEffect(() => { load(); }, [load]);
  const filtered = projects.filter((p) => `${p.name} ${p.url} ${p.environment}`.toLowerCase().includes(query.toLowerCase()));
  async function remove(project) {
    if (!window.confirm(`Delete “${project.name}” and all of its test history? This cannot be undone.`)) return;
    try { await api.delete(`/projects/${project._id}`); notify('Project and test history deleted.'); load(); } catch (error) { notify(getError(error), 'error'); }
  }
  return <div className="page-stack"><div className="page-heading"><div><div className="eyebrow"><span/> WORKSPACE INVENTORY</div><h1>Your projects</h1><p>Manage the websites and environments you quality-check.</p></div><button className="btn btn-primary" onClick={() => setShowCreate(true)}><Plus size={16}/> Add project</button></div>
    <div className="list-toolbar"><div className="search-field"><Search size={17}/><input placeholder="Search projects…" value={query} onChange={(e) => setQuery(e.target.value)}/></div><div className="toolbar-meta">{projects.length} {projects.length === 1 ? 'project' : 'projects'} <button className="icon-button" onClick={load} title="Refresh"><RefreshCw size={15}/></button></div></div>
    {loading ? <div className="project-grid">{[1,2,3].map((i) => <div className="project-card skeleton-card" key={i}/>)}</div> : filtered.length ? <div className="project-grid">{filtered.map((project) => <article className="project-card" key={project._id}><div className="project-card-top"><div className="project-icon-large"><Globe2 size={21}/></div><span className={`environment-tag env-tag-${project.environment}`}>{project.environment}</span><div className="project-actions"><button className="icon-button" onClick={() => setModalProject(project)} title="Edit project"><Pencil size={15}/></button><button className="icon-button danger-hover" onClick={() => remove(project)} title="Delete project"><Trash2 size={15}/></button></div></div><h3>{project.name}</h3><a className="project-url" href={project.url} target="_blank" rel="noreferrer">{project.url.replace(/^https?:\/\//, '').replace(/\/$/, '')}<ExternalLink size={13}/></a><p>{project.description || 'No description added for this project yet.'}</p><div className="project-card-meta"><span><RefreshCw size={13}/> {project.lastTestAt ? `Tested ${new Date(project.lastTestAt).toLocaleDateString()}` : 'Not tested yet'}</span><span>Added {new Date(project.createdAt).toLocaleDateString()}</span></div><div className="project-card-footer"><button className="btn btn-primary btn-sm" onClick={() => setRunProject(project._id)}> <span className="btn-play-dot"/> Run browser test</button><button className="text-button" onClick={() => navigate('/runs')}>History <ArrowUpRight size={14}/></button></div></article>)}</div> : <EmptyState title={query ? 'No matching projects' : 'Your workspace is ready for its first project'} description={query ? 'Try a different search term.' : 'Add a website URL to begin running real cross-browser checks.'} action={!query && <button className="btn btn-primary" onClick={() => setShowCreate(true)}><Plus size={16}/> Create your first project</button>}/>}
    {showCreate && <ProjectModal onClose={() => setShowCreate(false)} onSaved={load} notify={notify}/>}{modalProject && <ProjectModal project={modalProject} onClose={() => setModalProject(null)} onSaved={load} notify={notify}/>}{runProject && <NewRunModal projects={projects} initialProjectId={runProject} onClose={() => setRunProject(null)} onCreated={(run) => navigate(`/runs/${run._id}`)} notify={notify}/>}
  </div>;
}
