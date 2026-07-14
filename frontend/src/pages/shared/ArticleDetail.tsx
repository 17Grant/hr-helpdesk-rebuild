import { useState } from 'react';
import { Link, useParams, useNavigate } from 'react-router-dom';
import { ArrowLeft, Paperclip, Trash2, Pencil, Eye } from 'lucide-react';
import { Button, Badge, Card, CardContent, Spinner } from '../../components/ui/index';
import { ConfirmDialog } from '../../components/ui/ConfirmDialog';
import { useToast } from '../../components/ui/Toast';
import { useArticle, useDeleteArticle } from '../../hooks/useKnowledgeBase';
import { timeAgo } from '../../utils';

interface ArticleDetailProps {
  linkBase: string;
  canManage?: boolean;
}

export function ArticleDetail({ linkBase, canManage }: ArticleDetailProps) {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { toast } = useToast();
  const { data: article, isLoading } = useArticle(id ?? '');
  const deleteArticle = useDeleteArticle();
  const [confirmOpen, setConfirmOpen] = useState(false);

  if (isLoading) {
    return (
      <div className="flex justify-center py-16">
        <Spinner />
      </div>
    );
  }
  if (!article) return <p className="text-muted-foreground">Article not found.</p>;

  const handleDelete = async () => {
    await deleteArticle.mutateAsync(article.id);
    toast('Article deleted', 'success');
    navigate(linkBase);
  };

  return (
    <div className="space-y-4 max-w-3xl">
      <Link
        to={linkBase}
        className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to Knowledge Base
      </Link>

      <div className="flex items-start justify-between gap-3 flex-wrap">
        <div>
          <div className="flex items-center gap-2 flex-wrap mb-1">
            {article.category && <Badge variant="secondary">{article.category.name}</Badge>}
            {!article.isPublished && <Badge variant="warning">Draft</Badge>}
          </div>
          <h1 className="text-xl font-semibold">{article.title}</h1>
          <p className="text-xs text-muted-foreground mt-1 flex items-center gap-1 flex-wrap">
            By {article.author.name} · Updated {timeAgo(article.updatedAt)} ·
            <Eye className="h-3 w-3" />
            {article.viewCount} views
          </p>
        </div>

        {canManage && (
          <div className="flex gap-2 shrink-0">
            <Button asChild variant="outline" size="sm">
              <Link to={`${linkBase}/${article.id}/edit`}>
                <Pencil className="h-4 w-4 mr-1" />
                Edit
              </Link>
            </Button>
            <Button variant="destructive" size="sm" onClick={() => setConfirmOpen(true)}>
              <Trash2 className="h-4 w-4 mr-1" />
              Delete
            </Button>
          </div>
        )}
      </div>

      <Card>
        <CardContent className="p-6 prose prose-sm dark:prose-invert max-w-none">
          <div dangerouslySetInnerHTML={{ __html: article.content }} />
        </CardContent>
      </Card>

      {article.attachments.length > 0 && (
        <Card>
          <CardContent className="p-4 space-y-2">
            <p className="text-sm font-medium mb-2">Attachments</p>
            {article.attachments.map((att) => (
              <a
                key={att.id}
                href={att.filePath}
                target="_blank"
                rel="noreferrer"
                className="flex items-center gap-2 text-sm text-primary hover:underline"
              >
                <Paperclip className="h-4 w-4" />
                {att.fileName}
                {att.fileSize && (
                  <span className="text-xs text-muted-foreground">
                    ({(att.fileSize / 1024).toFixed(0)} KB)
                  </span>
                )}
              </a>
            ))}
          </CardContent>
        </Card>
      )}

      <ConfirmDialog
        open={confirmOpen}
        onClose={() => setConfirmOpen(false)}
        onConfirm={handleDelete}
        title="Delete this article?"
        message="This action cannot be undone. The article and its attachments will be permanently removed."
        confirmLabel="Delete"
        loading={deleteArticle.isPending}
      />
    </div>
  );
}