import { KnowledgeBaseList } from '../shared/KnowledgeBaseList';

export default function AgentKnowledgeBasePage() {
  return <KnowledgeBaseList linkBase="/agent/kb" canManage />;
}