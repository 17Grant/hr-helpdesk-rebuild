import { Link } from 'react-router-dom';
import { Eye, Paperclip, BookOpen } from 'lucide-react';
import { Badge } from '../ui/index';
import { timeAgo } from '../../utils';
import type { KnowledgeArticle } from '../../types';

interface KnowledgeArticleRowProps {
  article: KnowledgeArticle;
  linkBase: string; // e.g. '/employee/kb' or '/agent/kb' or '/admin/kb'
}

export function KnowledgeArticleRow({ article, linkBase }: KnowledgeArticleRowProps) {
  return (
    <Link
      to={`${linkBase}/${article.id}`}
      className="block hover:bg-muted/50 transition-colors rounded-lg border border-border/60 p-4 space-y-2"
    >
      <div className="flex items-start justify-between gap-3 flex-wrap">
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="flex items-center gap-1 text-xs text-muted-foreground">
              <BookOpen className="h-3 w-3" />
              KB
            </span>
            {!article.isPublished && <Badge variant="warning">Draft</Badge>}
          </div>
          <p className="font-medium text-sm mt-1 truncate">{article.title}</p>
          {article.summary && (
            <p className="text-xs text-muted-foreground mt-0.5 line-clamp-2">{article.summary}</p>
          )}
        </div>
      </div>

      <div className="flex items-center gap-4 text-xs text-muted-foreground flex-wrap">
        {article.category && (
          <span className="bg-secondary px-2 py-0.5 rounded-full">{article.category.name}</span>
        )}
        <span>By: {article.author.name}</span>
        <span className="flex items-center gap-1">
          <Eye className="h-3 w-3" />
          {article.viewCount}
        </span>
        {article.attachments?.length ? (
          <span className="flex items-center gap-1">
            <Paperclip className="h-3 w-3" />
            {article.attachments.length}
          </span>
        ) : null}
        <span>{timeAgo(article.updatedAt)}</span>
      </div>
    </Link>
  );
}

export function KnowledgeEmptyState({ message = 'No articles found' }: { message?: string }) {
  return (
    <div className="text-center py-16 text-muted-foreground">
      <div className="inline-flex h-12 w-12 items-center justify-center rounded-full bg-muted mb-3">
        <BookOpen className="h-6 w-6" />
      </div>
      <p className="text-sm">{message}</p>
    </div>
  );
}