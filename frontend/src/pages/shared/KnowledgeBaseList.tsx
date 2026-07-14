import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Search, Plus } from 'lucide-react';
import { Input, Button, Spinner } from '../../components/ui/index';
import CustomSelect from '../../components/ui/CustomSelect';
import { KnowledgeArticleRow, KnowledgeEmptyState } from '../../components/kb/KnowledgeArticleRow';
import { useArticles, useArticleSearch } from '../../hooks/useKnowledgeBase';
import api from '../../lib/api';

interface KnowledgeBaseListProps {
  linkBase: string;
  canManage?: boolean;
}

export function KnowledgeBaseList({ linkBase, canManage }: KnowledgeBaseListProps) {
  const [query, setQuery] = useState('');
  const [categoryId, setCategoryId] = useState('');

  const { data: categories } = useQuery({
    queryKey: ['categories'],
    queryFn: async () => (await api.get('/categories')).data,
  });

  const isSearching = query.trim().length > 0;
  const listQuery = useArticles({ categoryId: categoryId || undefined });
  const searchQuery = useArticleSearch(query, categoryId || undefined);
  const { data, isLoading } = isSearching ? searchQuery : listQuery;
  const articles = data?.articles ?? [];

  const categoryOptions = [
    { value: '', label: 'All categories' },
    ...(categories?.map((c: any) => ({ value: c.id, label: c.name })) ?? []),
  ];

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <h1 className="text-xl font-semibold">Knowledge Base</h1>
        {canManage && (
          <Button asChild size="sm">
            <Link to={`${linkBase}/new`}>
              <Plus className="h-4 w-4 mr-1" />
              New Article
            </Link>
          </Button>
        )}
      </div>

      <div className="flex items-center gap-3 flex-wrap">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            className="pl-9"
            placeholder="Search articles..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </div>
        <CustomSelect
          value={categoryId}
          onChange={setCategoryId}
          options={categoryOptions}
          className="w-48"
        />
      </div>

      {isLoading ? (
        <div className="flex justify-center py-16">
          <Spinner />
        </div>
      ) : articles.length === 0 ? (
        <KnowledgeEmptyState message={isSearching ? 'No matching articles' : 'No articles yet'} />
      ) : (
        <div className="space-y-2">
          {articles.map((article) => (
            <KnowledgeArticleRow key={article.id} article={article} linkBase={linkBase} />
          ))}
        </div>
      )}
    </div>
  );
}