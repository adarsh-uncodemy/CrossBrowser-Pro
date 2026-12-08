import { useState } from 'react';
import { api, getError } from '../api.js';
import Modal from './Modal.jsx';
import { Chrome, Monitor, Tablet, Smartphone, Globe2, Play, LoaderCircle, Compass, Code2 } from 'lucide-react';

const browserOptions = [
  { id: 'chromium', label: 'Chromium', note: 'Chrome, Edge and more', icon: Chrome },
  { id: 'firefox', label: 'Firefox', note: 'Mozilla Gecko engine', icon: Globe2 },
  { id: 'webkit', label: 'WebKit', note: 'Safari engine', icon: Compass }
];
const viewportOptions = [
  { id: 'desktop', label: 'Desktop', size: '1440 × 900', icon: Monitor },
  { id: 'laptop', label: 'Laptop', size: '1280 × 800', icon: Monitor },
  { id: 'tablet', label: 'Tablet', size: '768 × 1024', icon: Tablet },
  { id: 'mobile', label: 'Mobile', size: '390 × 844', icon: Smartphone }
];
const categories = [
  ['functional', 'Functional checks', 'Page rendering, title and images'],
  ['responsive', 'Responsive layout', 'Horizontal overflow at each viewport'],
  ['visual', 'Visual evidence', 'Full-page browser screenshots'],
  ['performance', 'Performance checks', 'Initial navigation timing'],
  ['console', 'Console & JavaScript', 'Console and uncaught page errors'],
  ['network', 'Network checks', 'Failed requests and HTTP errors']
];
function ToggleCard({ checked, onChange, icon: Icon, title, note }) {
  return <button type="button" onClick={onChange} className={`choice-card ${checked ? 'choice-active' : ''}`} aria-pressed={checked}><span className="choice-icon"><Icon size={19}/></span><span className="choice-copy"><b>{title}</b><small>{note}</small></span><span className="check-dot">{checked ? '✓' : ''}</span></button>;
}
export default function NewRunModal({ projects, initialProjectId, onClose, onCreated, notify }) {
  const [projectId, setProjectId] = useState(initialProjectId || projects[0]?._id || '');
  const [browsers, setBrowsers] = useState(['chromium', 'firefox', 'webkit']);
  const [viewports, setViewports] = useState(['desktop', 'mobile']);
  const [selectedCategories, setSelectedCategories] = useState(['functional', 'responsive', 'visual', 'performance', 'console', 'network']);
  const [busy, setBusy] = useState(false);
  const flip = (list, setList, value) => setList((current) => current.includes(value) ? current.filter((v) => v !== value) : [...current, value]);
  async function submit(event) {
    event.preventDefault();
    if (!projectId || !browsers.length || !viewports.length || !selectedCategories.length) return notify('Choose a project, browser, viewport and at least one test category.', 'error');
    if (browsers.length * viewports.length > 12) return notify('Choose no more than 12 browser and viewport combinations.', 'error');
    setBusy(true);
    try {
      const { data } = await api.post('/runs', { projectId, browsers, viewports, categories: selectedCategories });
      notify('Test run queued. Browser results will stream into the report.'); onCreated(data.run); onClose();
    } catch (error) { notify(getError(error), 'error'); } finally { setBusy(false); }
  }
  return <Modal title="Configure test run" description="Choose your browser matrix and the checks you want to execute." onClose={onClose} wide>
    <form onSubmit={submit} className="form-stack run-form">
      <label className="field"><span>Project to test</span><select required value={projectId} onChange={(e) => setProjectId(e.target.value)}><option value="">Select a project</option>{projects.map((p) => <option key={p._id} value={p._id}>{p.name} — {p.url}</option>)}</select></label>
      <div className="section-label-row"><div><h3>Browser engines</h3><p>Run the same checks in each selected engine.</p></div><span className="selection-count">{browsers.length} selected</span></div>
      <div className="choice-grid three">{browserOptions.map((b) => <ToggleCard key={b.id} {...b} checked={browsers.includes(b.id)} onChange={() => flip(browsers, setBrowsers, b.id)}/>)}</div>
      <div className="section-label-row"><div><h3>Viewports</h3><p>Representative viewport sizes, not physical-device emulation.</p></div><span className="selection-count">{viewports.length} selected</span></div>
      <div className="choice-grid four">{viewportOptions.map((v) => <ToggleCard key={v.id} {...v} checked={viewports.includes(v.id)} onChange={() => flip(viewports, setViewports, v.id)}/>)}</div>
      <div className="section-label-row"><div><h3>Test categories</h3><p>All checks run inside every browser and viewport combination.</p></div></div>
      <div className="category-grid">{categories.map(([id, label, note]) => <label key={id} className="category-option"><input type="checkbox" checked={selectedCategories.includes(id)} onChange={() => flip(selectedCategories, setSelectedCategories, id)}/><span><b>{label}</b><small>{note}</small></span></label>)}</div>
      <div className="run-estimate"><Code2 size={18}/><span><b>{browsers.length * viewports.length} execution combinations</b><small>Runs sequentially to keep resource usage predictable. A maximum of 12 combinations is allowed.</small></span></div>
      <div className="modal-actions"><button type="button" className="btn btn-ghost" onClick={onClose}>Cancel</button><button className="btn btn-primary" disabled={busy || !projects.length}>{busy ? <LoaderCircle size={16} className="spin"/> : <Play size={16}/>} Start automated tests</button></div>
    </form>
  </Modal>;
}
