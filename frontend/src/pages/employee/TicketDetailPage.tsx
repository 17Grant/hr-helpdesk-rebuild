import { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { ArrowLeft, Paperclip, Send, Clock, User, Tag, AlertCircle } from 'lucide-react';
import api from '../../lib/api';
import { Button, Textarea, Card, CardContent, CardHeader, CardTitle, Spinner, Separator } from '../../components/ui/index';
import { PriorityBadge, StatusBadge } from '../../components/tickets/TicketRow';
import { useToast } from '../../components/ui/Toast';
import { useAuthStore } from '../../store/auth.store';
import { formatDateTime, getErrorMessage } from '../../utils';
import type { Ticket } from '../../types';

export default function TicketDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { user } = useAuthStore();
  const { toast } = useToast();
  const qc = useQueryClient();
  const [comment, setComment] = useState('');
  const [isInternal, setIsInternal] = useState(false);

  const { data: ticket, isLoading } = useQuery<Ticket>({
    queryKey: ['ticket', id],
    queryFn: () => api.get(`/tickets/${id}`).then((r) => r.data),
  });

  const addComment = useMutation({
    mutationFn: () => api.post(`/tickets/${id}/comments`, { content: comment, isInternal }),
    onSuccess: () => {
      setComment('');
      qc.invalidateQueries({ queryKey: ['ticket', id] });
      toast('Comment added', 'success');
    },
    onError: (err) => toast(getErrorMessage(err), 'error'),
  });

  const backPath = user?.role === 'ADMIN' ? '/admin/tickets' : user?.role === 'HR_AGENT' ? '/agent' : '/employee';

  if (isLoading) return <div className="flex justify-center py-20"><Spinner /></div>;
  if (!ticket) return <div className="text-center py-20 text-muted-foreground">Ticket not found</div>;

  return (
    <div className="max-w-4xl space-y-6">
      {/* Header */}
      <div className="flex items-start gap-3">
        <Button variant="ghost" size="icon" onClick={() => navigate(backPath)}>
          <ArrowLeft className="h-4 w-4" />
        </Button>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap mb-1">
            <span className="font-mono text-sm text-muted-foreground">{ticket.ticketNumber}</span>
            <PriorityBadge priority={ticket.priority} />
            <StatusBadge status={ticket.status} />
          </div>
          <h1 className="text-xl font-bold">{ticket.title}</h1>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Main content */}
        <div className="lg:col-span-2 space-y-4">
          {/* Description */}
          <Card>
            <CardHeader className="pb-2"><CardTitle className="text-sm font-medium text-muted-foreground">Description</CardTitle></CardHeader>
            <CardContent>
              <p className="text-sm whitespace-pre-wrap">{ticket.description}</p>
              {ticket.attachments?.length > 0 && (
                <div className="mt-4 space-y-1 border-t pt-3">
                  <p className="text-xs font-medium text-muted-foreground mb-2">Attachments</p>
                  {ticket.attachments.map((att, i) => (
                    <a key={i} href={att} target="_blank" rel="noreferrer"
                      className="flex items-center gap-2 text-sm text-primary hover:underline">
                      <Paperclip className="h-3 w-3" />
                      {att.split('/').pop()}
                    </a>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          {/* Resolution note */}
          {ticket.resolutionNote && (
            <Card className="border-green-200 dark:border-green-800 bg-green-50/50 dark:bg-green-950/20">
              <CardContent className="pt-4">
                <div className="flex items-start gap-2">
                  <AlertCircle className="h-4 w-4 text-green-600 mt-0.5 shrink-0" />
                  <div>
                    <p className="text-sm font-medium text-green-800 dark:text-green-400">Resolution</p>
                    <p className="text-sm mt-1 text-green-700 dark:text-green-300">{ticket.resolutionNote}</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          )}

          {/* Comments */}
          <Card>
            <CardHeader className="pb-2"><CardTitle className="text-sm">Discussion ({ticket.comments?.length ?? 0})</CardTitle></CardHeader>
            <CardContent className="space-y-4">
              {ticket.comments?.length === 0 && (
                <p className="text-sm text-muted-foreground text-center py-4">No comments yet.</p>
              )}
              {ticket.comments?.map((c) => (
                <div key={c.id} className={`rounded-lg p-3 text-sm ${c.isInternal ? 'bg-yellow-50 dark:bg-yellow-950/20 border border-yellow-200 dark:border-yellow-800' : 'bg-muted'}`}>
                  <div className="flex items-center gap-2 mb-1">
                    <div className="h-6 w-6 rounded-full bg-primary/10 flex items-center justify-center text-xs font-medium text-primary">
                      {c.author.name[0]}
                    </div>
                    <span className="font-medium">{c.author.name}</span>
                    <span className="text-xs text-muted-foreground">{formatDateTime(c.createdAt)}</span>
                    {c.isInternal && <span className="text-xs bg-yellow-200 dark:bg-yellow-900 text-yellow-800 dark:text-yellow-200 px-1.5 py-0.5 rounded">Internal</span>}
                  </div>
                  <p className="whitespace-pre-wrap pl-8">{c.content}</p>
                </div>
              ))}

              {/* Add comment */}
              {ticket.status !== 'CLOSED' && (
                <div className="pt-2 border-t space-y-2">
                  {user?.role !== 'EMPLOYEE' && (
                    <label className="flex items-center gap-2 text-sm cursor-pointer">
                      <input type="checkbox" checked={isInternal} onChange={(e) => setIsInternal(e.target.checked)} className="rounded" />
                      <span className="text-muted-foreground">Internal note (hidden from employee)</span>
                    </label>
                  )}
                  <Textarea
                    placeholder="Add a comment..."
                    value={comment}
                    onChange={(e) => setComment(e.target.value)}
                    rows={3}
                  />
                  <Button size="sm" onClick={() => addComment.mutate()} disabled={!comment.trim()} loading={addComment.isPending}>
                    <Send className="h-3 w-3" />
                    Send
                  </Button>
                </div>
              )}
            </CardContent>
          </Card>

          {/* History */}
          <Card>
            <CardHeader className="pb-2"><CardTitle className="text-sm">Activity History</CardTitle></CardHeader>
            <CardContent>
              <div className="space-y-2">
                {ticket.history?.map((h) => (
                  <div key={h.id} className="flex items-start gap-2 text-xs text-muted-foreground">
                    <Clock className="h-3 w-3 mt-0.5 shrink-0" />
                    <div>
                      <span className="text-foreground">{h.actorName}</span> — {h.details}
                      <span className="ml-2">{formatDateTime(h.createdAt)}</span>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Sidebar */}
        <div className="space-y-4">
          <Card>
            <CardHeader className="pb-2"><CardTitle className="text-sm">Details</CardTitle></CardHeader>
            <CardContent className="space-y-3 text-sm">
              <div>
                <p className="text-xs text-muted-foreground mb-1 flex items-center gap-1"><Tag className="h-3 w-3" />Category</p>
                <p>{ticket.category?.name ?? <span className="text-orange-600">Uncategorized</span>}</p>
              </div>
              <Separator />
              <div>
                <p className="text-xs text-muted-foreground mb-1 flex items-center gap-1"><User className="h-3 w-3" />Created by</p>
                <p>{ticket.creator.name}</p>
                <p className="text-xs text-muted-foreground">{ticket.creator.email}</p>
              </div>
              <Separator />
              <div>
                <p className="text-xs text-muted-foreground mb-1">Assigned to</p>
                <p>{ticket.assignee?.name ?? <span className="text-muted-foreground">Unassigned</span>}</p>
              </div>
              <Separator />
              <div>
                <p className="text-xs text-muted-foreground mb-1">Created</p>
                <p>{formatDateTime(ticket.createdAt)}</p>
              </div>
              {ticket.resolvedAt && (
                <>
                  <Separator />
                  <div>
                    <p className="text-xs text-muted-foreground mb-1">Resolved</p>
                    <p>{formatDateTime(ticket.resolvedAt)}</p>
                  </div>
                </>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
