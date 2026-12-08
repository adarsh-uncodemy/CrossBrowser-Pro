import { CheckCircle2, XCircle, Clock3, LoaderCircle, Ban, AlertTriangle } from 'lucide-react';
const config = {
  passed: { label: 'Passed', icon: CheckCircle2 }, failed: { label: 'Failed', icon: XCircle },
  queued: { label: 'Queued', icon: Clock3 }, running: { label: 'Running', icon: LoaderCircle },
  cancelled: { label: 'Cancelled', icon: Ban }, error: { label: 'Error', icon: AlertTriangle },
  skipped: { label: 'Skipped', icon: Clock3 }
};
export default function StatusBadge({ status = 'queued' }) {
  const item = config[status] || config.queued; const Icon = item.icon;
  return <span className={`status-badge status-${status}`}><Icon size={13} className={status === 'running' ? 'spin' : ''}/>{item.label}</span>;
}
