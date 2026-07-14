import { ArticleDetail } from '../shared/ArticleDetail';

export default function AdminArticleDetailPage() {
  return <ArticleDetail linkBase="/admin/kb" canManage />;
}