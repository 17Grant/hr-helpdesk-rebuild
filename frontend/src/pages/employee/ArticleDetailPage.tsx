import { ArticleDetail } from '../shared/ArticleDetail';

export default function EmployeeArticleDetailPage() {
  return <ArticleDetail linkBase="/employee/kb" canManage={false} />;
}