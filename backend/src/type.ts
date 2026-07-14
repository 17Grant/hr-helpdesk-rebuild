// src/types.ts

// Fallbacks if these aren't globally available or imported from Prisma yet
export type Role = 'EMPLOYEE' | 'HR_AGENT' | 'ADMIN';

export interface Category {
  id: string;
  name: string;
  description?: string;
  isActive: boolean;
}

export interface Pagination {
  page: number;
  limit: number;
  total: number;
  pages: number;
}

// ─── Knowledge Base Interfaces ──────────────────────────────────
export interface KnowledgeAttachment {
  id: string;
  fileName: string;
  filePath: string;
  fileSize?: number;
  mimeType?: string;
  uploadedAt: string;
}

export interface KnowledgeArticle {
  id: string;
  title: string;
  content: string;
  summary?: string;
  categoryId?: string;
  category?: Category;
  authorId: string;
  author: { id: string; name: string; role: Role };
  isPublished: boolean;
  viewCount: number;
  createdAt: string;
  updatedAt: string;
  attachments: KnowledgeAttachment[];
}

export interface KnowledgeArticlesResponse {
  articles: KnowledgeArticle[];
  pagination?: Pagination;
}