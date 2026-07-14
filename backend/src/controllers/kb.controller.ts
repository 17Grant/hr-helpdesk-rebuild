import { Response } from 'express';
import xss from 'xss';
import { Prisma } from '@prisma/client';
import prisma from '../utils/prisma';
import { AuthRequest } from '../middleware/auth.middleware';
import { AppError } from '../middleware/error.middleware';
import { logAction } from '../services/log.service';

const ARTICLE_INCLUDE = {
  category: true,
  author: { select: { id: true, name: true, role: true } },
  attachments: { orderBy: { uploadedAt: 'asc' as const } },
};

// ── LIST ARTICLES ──────────────────────────────────────────────
export async function getArticles(req: AuthRequest, res: Response): Promise<void> {
  const { role } = req.user!;
  const { categoryId, page = '1', limit = '20' } = req.query as Record<string, string>;
  const skip = (parseInt(page) - 1) * parseInt(limit);
  const take = parseInt(limit);

  const where: Record<string, unknown> = {};
  if (categoryId) where.categoryId = categoryId;

  // Employees only ever see published articles
  if (role === 'EMPLOYEE') where.isPublished = true;

  const [articles, total] = await Promise.all([
    prisma.knowledgeArticle.findMany({
      where,
      skip,
      take,
      orderBy: { createdAt: 'desc' },
      include: ARTICLE_INCLUDE,
    }),
    prisma.knowledgeArticle.count({ where }),
  ]);

  res.json({ articles, pagination: { page: parseInt(page), limit: take, total } });
}

// ── FULL-TEXT SEARCH ───────────────────────────────────────────
export async function searchArticles(req: AuthRequest, res: Response): Promise<void> {
  const { role } = req.user!;
  const { q, categoryId } = req.query as Record<string, string>;

  if (!q?.trim()) throw new AppError('Query parameter "q" is required');

  const publishedOnly = role === 'EMPLOYEE';

  // Build the WHERE clause safely with Prisma.sql fragments — you cannot
  // interpolate the result of prisma.$queryRaw (a Promise) into another
  // tagged-template query; Prisma.sql/Prisma.join is the correct way to
  // compose conditional raw SQL fragments.
  const conditions = [
    Prisma.sql`"searchVector" @@ plainto_tsquery('english', ${q})`,
  ];
  if (publishedOnly) conditions.push(Prisma.sql`"isPublished" = true`);
  if (categoryId) conditions.push(Prisma.sql`"categoryId" = ${categoryId}`);

  const whereClause = Prisma.join(conditions, ' AND ');

  // Rank matches by relevance using the tsvector column populated via trigger.
  // plainto_tsquery safely handles arbitrary user input (no injection risk).
  const ranked = await prisma.$queryRaw<{ id: string; rank: number }[]>`
    SELECT id, ts_rank("searchVector", plainto_tsquery('english', ${q})) as rank
    FROM knowledge_articles
    WHERE ${whereClause}
    ORDER BY rank DESC
    LIMIT 50
  `;

  if (ranked.length === 0) {
    res.json({ articles: [] });
    return;
  }

  const ids = ranked.map((r) => r.id);
  const articles = await prisma.knowledgeArticle.findMany({
    where: { id: { in: ids } },
    include: ARTICLE_INCLUDE,
  });

  // Preserve relevance order from the ranked query
  const rankOrder = new Map(ids.map((id, i) => [id, i]));
  articles.sort((a: any, b: any) => rankOrder.get(a.id)! - rankOrder.get(b.id)!);

  res.json({ articles });
}

// ── GET SINGLE ARTICLE ─────────────────────────────────────────
export async function getArticle(req: AuthRequest, res: Response): Promise<void> {
  const { id } = req.params;
  const { role } = req.user!;

  const article = await prisma.knowledgeArticle.findUnique({
    where: { id },
    include: ARTICLE_INCLUDE,
  });

  if (!article) throw new AppError('Article not found', 404);
  if (role === 'EMPLOYEE' && !article.isPublished) {
    throw new AppError('Forbidden', 403);
  }

  await prisma.knowledgeArticle.update({
    where: { id },
    data: { viewCount: { increment: 1 } },
  });

  res.json(article);
}

// ── CREATE ARTICLE ─────────────────────────────────────────────
export async function createArticle(req: AuthRequest, res: Response): Promise<void> {
  const { title, content, summary, categoryId, isPublished } = req.body;
  const files = (req.files as Express.Multer.File[]) || [];

  if (!title?.trim() || !content?.trim()) {
    throw new AppError('Title and content are required');
  }

  const article = await prisma.knowledgeArticle.create({
    data: {
      title: xss(title.trim()),
      content: xss(content.trim()),
      summary: summary ? xss(summary.trim()) : null,
      categoryId: categoryId || null,
      authorId: req.user!.userId,
      isPublished: isPublished !== undefined ? Boolean(isPublished) : true,
      attachments: {
        create: files.map((f) => ({
          fileName: f.originalname,
          filePath: `/uploads/kb/${f.filename}`,
          fileSize: f.size,
          mimeType: f.mimetype,
        })),
      },
    },
    include: ARTICLE_INCLUDE,
  });

  await logAction(req.user!.userId, 'KB_ARTICLE_CREATED', `KB article "${article.title}" created`, req);
  res.status(201).json(article);
}

// ── UPDATE ARTICLE ─────────────────────────────────────────────
export async function updateArticle(req: AuthRequest, res: Response): Promise<void> {
  const { id } = req.params;
  const { title, content, summary, categoryId, isPublished } = req.body;

  const existing = await prisma.knowledgeArticle.findUnique({ where: { id } });
  if (!existing) throw new AppError('Article not found', 404);

  const updateData: Record<string, unknown> = {};
  if (title !== undefined) updateData.title = xss(title.trim());
  if (content !== undefined) updateData.content = xss(content.trim());
  if (summary !== undefined) updateData.summary = summary ? xss(summary.trim()) : null;
  if (categoryId !== undefined) updateData.categoryId = categoryId || null;
  if (isPublished !== undefined) updateData.isPublished = Boolean(isPublished);

  const article = await prisma.knowledgeArticle.update({
    where: { id },
    data: updateData,
    include: ARTICLE_INCLUDE,
  });

  await logAction(req.user!.userId, 'KB_ARTICLE_UPDATED', `KB article "${article.title}" updated`, req);
  res.json(article);
}

// ── DELETE ARTICLE ──────────────────────────────────────────────
export async function deleteArticle(req: AuthRequest, res: Response): Promise<void> {
  const { id } = req.params;

  const article = await prisma.knowledgeArticle.findUnique({ where: { id } });
  if (!article) throw new AppError('Article not found', 404);

  // Attachments cascade-delete at the DB level (onDelete: Cascade in schema);
  // actual files on disk are NOT removed here — wire that into your file
  // cleanup routine if you have one (same as ticket attachments would need).
  await prisma.knowledgeArticle.delete({ where: { id } });

  await logAction(req.user!.userId, 'KB_ARTICLE_DELETED', `KB article "${article.title}" deleted`, req);
  res.json({ message: 'Article deleted' });
}

// ── ADD ATTACHMENTS TO EXISTING ARTICLE ─────────────────────────
export async function addAttachments(req: AuthRequest, res: Response): Promise<void> {
  const { id } = req.params;
  const files = (req.files as Express.Multer.File[]) || [];

  if (!files.length) throw new AppError('No files uploaded');

  const article = await prisma.knowledgeArticle.findUnique({ where: { id } });
  if (!article) throw new AppError('Article not found', 404);

  await prisma.knowledgeAttachment.createMany({
    data: files.map((f) => ({
      articleId: id,
      fileName: f.originalname,
      filePath: `/uploads/kb/${f.filename}`,
      fileSize: f.size,
      mimeType: f.mimetype,
    })),
  });

  const updated = await prisma.knowledgeArticle.findUnique({
    where: { id },
    include: ARTICLE_INCLUDE,
  });

  await logAction(req.user!.userId, 'KB_ATTACHMENT_ADDED', `${files.length} file(s) added to "${article.title}"`, req);
  res.status(201).json(updated);
}

// ── DELETE ATTACHMENT ────────────────────────────────────────────
export async function deleteAttachment(req: AuthRequest, res: Response): Promise<void> {
  const { attachmentId } = req.params;

  const attachment = await prisma.knowledgeAttachment.findUnique({ where: { id: attachmentId } });
  if (!attachment) throw new AppError('Attachment not found', 404);

  await prisma.knowledgeAttachment.delete({ where: { id: attachmentId } });

  await logAction(req.user!.userId, 'KB_ATTACHMENT_DELETED', `Attachment "${attachment.fileName}" removed`, req);
  res.json({ message: 'Attachment removed' });
}