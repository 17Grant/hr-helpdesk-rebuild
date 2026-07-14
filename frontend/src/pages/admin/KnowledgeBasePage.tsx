import { KnowledgeBaseList } from '../shared/KnowledgeBaseList';

export default function AdminKnowledgeBasePage() {
  return <KnowledgeBaseList linkBase="/admin/kb" canManage />;
}