export type Role = 'EMPLOYEE' | 'HR_AGENT' | 'ADMIN';
export type TicketStatus = 'OPEN' | 'IN_PROGRESS' | 'RESOLVED' | 'CLOSED';
export type Priority = 'LOW' | 'MEDIUM' | 'HIGH';

export interface User {
  id: string;
  email: string;
  name: string;
  role: Role;
  isActive: boolean;
  createdAt: string;
  _count?: { ticketsAssigned: number; ticketsCreated: number };
}

export interface Category {
  id: string;
  name: string;
  description?: string;
  isActive: boolean;
}

export interface Comment {
  id: string;
  content: string;
  isInternal: boolean;
  createdAt: string;
  author: { id: string; name: string; role: Role };
}

export interface TicketHistory {
  id: string;
  action: string;
  details: string;
  oldValue?: string;
  newValue?: string;
  actorName: string;
  actorRole: string;
  createdAt: string;
}

export interface Ticket {
  id: string;
  ticketNumber: string;
  title: string;
  description: string;
  priority: Priority;
  status: TicketStatus;
  categoryId?: string;
  category?: Category;
  mlCategory?: string;
  mlConfidence?: number;
  mlSuggested: boolean;
  creatorId: string;
  creator: { id: string; name: string; email: string };
  assigneeId?: string;
  assignee?: { id: string; name: string; email: string };
  resolvedAt?: string;
  resolutionNote?: string;
  attachments: string[];
  createdAt: string;
  updatedAt: string;
  comments?: Comment[];
  history?: TicketHistory[];
  _count?: { comments: number };
}

export interface Pagination {
  page: number;
  limit: number;
  total: number;
  pages: number;
}

export interface TicketsResponse {
  tickets: Ticket[];
  pagination: Pagination;
}

export interface AnalyticsSummary {
  summary: {
    total: number;
    open: number;
    inProgress: number;
    resolved: number;
    closed: number;
    uncategorized: number;
  };
  dailyTickets: { date: string; count: number }[];
  byCategory: { category: string; count: number }[];
  avgResolutionHours: number;
  agentWorkload: { name: string; tickets: number }[];
}

export interface MLStatus {
  healthy: boolean;
  info?: {
    trained: boolean;
    accuracy?: number;
    f1_score?: number;
    trained_at?: string;
    samples?: number;
    categories?: string[];
  };
}

export interface AppSettings {
  mlConfidenceThreshold: number;
  smtpHost?: string;
  smtpPort?: number;
  smtpUser?: string;
  smtpPass?: string;
  emailFrom?: string;
  maxFileSizeMb: number;
}

// ─── Knowledge Base Type Extensions ─────────────────────────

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