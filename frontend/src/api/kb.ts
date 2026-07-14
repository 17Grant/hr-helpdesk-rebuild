import api from '../lib/api';
import type { KnowledgeArticle, KnowledgeArticlesResponse } from '../types';

export interface KbListParams {
  categoryId?: string;
  page?: number;
  limit?: number;
}

export async function getArticles(params: KbListParams = {}): Promise<KnowledgeArticlesResponse> {
  const { data } = await api.get('/kb', { params });
  return data;
}

export async function searchArticles(
  q: string,
  categoryId?: string
): Promise<{ articles: KnowledgeArticle[] }> {
  const { data } = await api.get('/kb/search', { params: { q, categoryId } });
  return data;
}

export async function getArticle(id: string): Promise<KnowledgeArticle> {
  const { data } = await api.get(`/kb/${id}`);
  return data;
}

export interface CreateArticleInput {
  title: string;
  content: string;
  summary?: string;
  categoryId?: string;
  isPublished?: boolean;
  attachments?: File[];
}

export interface UpdateArticleInput {
  title?: string;
  content?: string;
  summary?: string;
  categoryId?: string;
  isPublished?: boolean;
}

function buildFormData(input: CreateArticleInput): FormData {
  const fd = new FormData();
  fd.append('title', input.title);
  fd.append('content', input.content);
  if (input.summary) fd.append('summary', input.summary);
  if (input.categoryId) fd.append('categoryId', input.categoryId);
  if (input.isPublished !== undefined) fd.append('isPublished', String(input.isPublished));
  (input.attachments || []).forEach((file) => fd.append('attachments', file));
  return fd;
}

export async function createArticle(input: CreateArticleInput): Promise<KnowledgeArticle> {
  const { data } = await api.post('/kb', buildFormData(input), {
    headers: { 'Content-Type': 'multipart/form-data' },
  });
  return data;
}

export async function updateArticle(id: string, input: UpdateArticleInput): Promise<KnowledgeArticle> {
  const { data } = await api.patch(`/kb/${id}`, input);
  return data;
}

export async function deleteArticle(id: string): Promise<{ message: string }> {
  const { data } = await api.delete(`/kb/${id}`);
  return data;
}

export async function addAttachments(id: string, files: File[]): Promise<KnowledgeArticle> {
  const fd = new FormData();
  files.forEach((file) => fd.append('attachments', file));
  const { data } = await api.post(`/kb/${id}/attachments`, fd, {
    headers: { 'Content-Type': 'multipart/form-data' },
  });
  return data;
}

export async function deleteAttachment(
  articleId: string,
  attachmentId: string
): Promise<{ message: string }> {
  const { data } = await api.delete(`/kb/${articleId}/attachments/${attachmentId}`);
  return data;
}