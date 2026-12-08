import { useState } from 'react';
import { api, getError } from '../api.js';
import Modal from './Modal.jsx';
import { LoaderCircle, Globe2 } from 'lucide-react';

export default function ProjectModal({ project, onClose, onSaved, notify }) {
  const [form, setForm] = useState({ name: project?.name || '', url: project?.url || '', description: project?.description || '', environment: project?.environment || 'staging' });
  const [busy, setBusy] = useState(false);
  const update = (key, value) => setForm((current) => ({ ...current, [key]: value }));
  async function submit(event) {
    event.preventDefault(); setBusy(true);
    try {
      const { data } = project ? await api.patch(`/projects/${project._id}`, form) : await api.post('/projects', form);
      notify(project ? 'Project updated successfully.' : 'Project created successfully.'); onSaved(data.project); onClose();
    } catch (error) { notify(getError(error), 'error'); } finally { setBusy(false); }
  }
  return <Modal title={project ? 'Edit project' : 'Create a project'} description="Connect a website that you want to quality-check across browsers." onClose={onClose}>
    <form className="form-stack" onSubmit={submit}>
      <label className="field"><span>Project name</span><input required minLength="2" maxLength="100" placeholder="e.g. Marketing website" value={form.name} onChange={(e) => update('name', e.target.value)}/></label>
      <label className="field"><span>Website URL</span><div className="input-icon-wrap"><Globe2 size={17}/><input required type="url" placeholder="https://example.com" value={form.url} onChange={(e) => update('url', e.target.value)}/></div><small>Use a full URL, including https://. Local URLs can be enabled for development in backend settings.</small></label>
      <div className="form-grid"><label className="field"><span>Environment</span><select value={form.environment} onChange={(e) => update('environment', e.target.value)}><option value="development">Development</option><option value="staging">Staging</option><option value="production">Production</option></select></label><label className="field"><span>Description <em>Optional</em></span><input maxLength="500" placeholder="What is this project?" value={form.description} onChange={(e) => update('description', e.target.value)}/></label></div>
      <div className="modal-actions"><button type="button" className="btn btn-ghost" onClick={onClose}>Cancel</button><button className="btn btn-primary" disabled={busy}>{busy && <LoaderCircle size={16} className="spin"/>}{project ? 'Save changes' : 'Create project'}</button></div>
    </form>
  </Modal>;
}
