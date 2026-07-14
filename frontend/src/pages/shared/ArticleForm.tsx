import { useState, useEffect, FormEvent } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Save } from 'lucide-react';
import { Input, Textarea, Label, Button } from '../../components/ui/index';
import CustomSelect from '../../components/ui/CustomSelect';
import { useArticle, useCreateArticle, useUpdateArticle } from '../../hooks/useKnowledgeBase';
import api from '../../lib/api';

interface ArticleFormProps {
  linkBase: string;
}

export function ArticleForm({ linkBase }: ArticleFormProps) {
  const { id } = useParams<{ id: string }>();
  const isEdit = !!id;
  const navigate = useNavigate();

  const { data: existing } = useArticle(id ?? '');
  const { data: categories } = useQuery({
    queryKey: ['categories'],
    queryFn: async () => (await api.get('/categories')).data,
  });

  const createArticle = useCreateArticle();
  const updateArticle = useUpdateArticle(id ?? '');

  const [title, setTitle] = useState('');
  const [summary, setSummary] = useState('');
  const [content, setContent] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [isPublished, setIsPublished] = useState(true);
  const [files, setFiles] = useState<File[]>([]);

  useEffect(() => {
    if (existing) {
      setTitle(existing.title);
      setSummary(existing.summary ?? '');
      setContent(existing.content);
      setCategoryId(existing.categoryId ?? '');
      setIsPublished(existing.isPublished);
    }
  }, [existing]);

  const saving = createArticle.isPending || updateArticle.isPending;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (isEdit) {
      await updateArticle.mutateAsync({ title, content, summary, categoryId, isPublished });
      navigate(`${linkBase}/${id}`);
    } else {
      const created = await createArticle.mutateAsync({
        title,
        content,
        summary,
        categoryId,
        isPublished,
        attachments: files,
      });
      navigate(`${linkBase}/${created.id}`);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4 max-w-2xl">
      <h1 className="text-xl font-semibold">{isEdit ? 'Edit Article' : 'New Article'}</h1>

      <div className="space-y-1.5">
        <Label htmlFor="title">Title</Label>
        <Input id="title" value={title} onChange={(e) => setTitle(e.target.value)} required />
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="summary">Summary (optional)</Label>
        <Input id="summary" value={summary} onChange={(e) => setSummary(e.target.value)} />
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="category">Category</Label>
        <CustomSelect
          value={categoryId}
          onChange={setCategoryId}
          options={[
            { value: '', label: 'Uncategorized' },
            ...(categories?.map((c: any) => ({ value: c.id, label: c.name })) ?? []),
          ]}
        />
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="content">Content</Label>
        <Textarea
          id="content"
          rows={12}
          value={content}
          onChange={(e) => setContent(e.target.value)}
          required
        />
      </div>

      {!isEdit && (
        <div className="space-y-1.5">
          <Label htmlFor="attachments">Attachments (PDF, optional)</Label>
          <Input
            id="attachments"
            type="file"
            multiple
            accept="application/pdf"
            onChange={(e) => setFiles(Array.from(e.target.files ?? []))}
          />
        </div>
      )}

      <div className="flex items-center gap-2">
        <input
          id="published"
          type="checkbox"
          checked={isPublished}
          onChange={(e) => setIsPublished(e.target.checked)}
          className="h-4 w-4 rounded border-input"
        />
        <Label htmlFor="published">Published (visible to employees)</Label>
      </div>

      <Button type="submit" loading={saving}>
        <Save className="h-4 w-4 mr-1" />
        {isEdit ? 'Save Changes' : 'Create Article'}
      </Button>
    </form>
  );
}