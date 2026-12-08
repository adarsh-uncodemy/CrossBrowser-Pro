import { FolderSearch } from 'lucide-react';
export default function EmptyState({ title = 'Nothing here yet', description = 'Your activity will appear here when you get started.', action }) {
  return <div className="empty-state"><div className="empty-icon"><FolderSearch size={25}/></div><h3>{title}</h3><p>{description}</p>{action}</div>;
}
