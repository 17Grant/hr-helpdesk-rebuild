import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import * as kbApi from '../api/kb';
import type { KbListParams, CreateArticleInput, UpdateArticleInput } from '../api/kb';

export function useArticles(params: KbListParams = {}) {
  return useQuery({
    queryKey: ['kb-articles', params],
    queryFn: () => kbApi.getArticles(params),
  });
}

export function useArticleSearch(q: string, categoryId?: string) {
  return useQuery({
    queryKey: ['kb-search', q, categoryId],
    queryFn: () => kbApi.searchArticles(q, categoryId),
    enabled: q.trim().length > 0,
  });
}

export function useArticle(id: string) {
  return useQuery({
    queryKey: ['kb-article', id],
    queryFn: () => kbApi.getArticle(id),
    enabled: !!id,
  });
}

export function useCreateArticle() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: CreateArticleInput) => kbApi.createArticle(input),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['kb-articles'] }),
  });
}

export function useUpdateArticle(id: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: UpdateArticleInput) => kbApi.updateArticle(id, input),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['kb-article', id] });
      qc.invalidateQueries({ queryKey: ['kb-articles'] });
    },
  });
}

export function useDeleteArticle() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => kbApi.deleteArticle(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['kb-articles'] }),
  });
}

export function useAddAttachments(articleId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (files: File[]) => kbApi.addAttachments(articleId, files),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['kb-article', articleId] }),
  });
}

export function useDeleteAttachment(articleId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (attachmentId: string) => kbApi.deleteAttachment(articleId, attachmentId),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['kb-article', articleId] }),
  });
}