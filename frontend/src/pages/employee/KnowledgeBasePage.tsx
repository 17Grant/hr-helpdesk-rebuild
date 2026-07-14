import { KnowledgeBaseList } from '../shared/KnowledgeBaseList';

export default function EmployeeKnowledgeBasePage() {
  return <KnowledgeBaseList linkBase="/employee/kb" canManage={false} />;
}