import { useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api from '../../lib/api';
import {
  Card, CardContent, CardHeader, CardTitle, Button, Badge,
  Textarea, Label, Spinner,
} from '../../components/ui/index';
import CustomSelect from '../../components/ui/CustomSelect';
import { Modal } from '../../components/ui/Modal';
import { useToast } from '../../components/ui/Toast';
import {
  statusColor, statusLabel, priorityColor, timeAgo,
  formatDateTime, getErrorMessage,
} from '../../utils';
import { ArrowLeft, Brain, Lock, MessageSquare, History, Paperclip } from 'lucide-react';
import type { Ticket, User, Category } from '../../types';

const STATUS_OPTIONS = [
  { value: 'OPEN', label: 'Open' },
  { value: 'IN_PROGRESS', label: 'In Progress' },
  { value: 'RESOLVED', label: 'Resolved' },
  { value: 'CLOSED', label: 'Closed' },
];

export default function AgentTicketDetail({ basePath = '/agent' }: { basePath?: string }) {
  const { id } = useParams<{ id: string }>();
  const qc = useQueryClient();
  const { toast } = useToast();
  const [comment, setComment] = useState('');
  const [isInternal, setIsInternal] = useState(false);
  const [showResolve, setShowResolve] = useState(false);
  const [resolutionNote, setResolutionNote] = useState('');
  const [mlSuggestion, setMlSuggestion] = useState<{ category: string; confidence: number } | null>(null);

  const { data: ticket, isLoading } = useQuery<Ticket>({
    queryKey: ['ticket', id],
    queryFn: () => api.get(`/tickets/${id}`).then(r => r.data),
  });

  const { data: agents } = useQuery<User[]>({
    queryKey: ['agents'],
    queryFn: () => api.get('/users/agents').then(r => r.data),
  });

  const { data: categories } = useQuery<Category[]>({
    queryKey: ['categories'],
    queryFn: () => api.get('/categories').then(r => r.data),
  });

  const invalidate = () => qc.invalidateQueries({ queryKey: ['ticket', id] });

  const updateMut = useMutation({
    mutationFn: (data: Record<string, unknown>) => api.patch(`/tickets/${ticket!.id}`, data),
    onSuccess: () => { toast('Ticket updated', 'success'); invalidate(); },
    onError: (e) => toast(getErrorMessage(e), 'error'),
  });

  const commentMut = useMutation({
    mutationFn: () => api.post(`/tickets/${ticket!.id}/comments`, { content: comment, isInternal }),
    onSuccess: () => { toast('Comment added', 'success'); setComment(''); invalidate(); },
    onError: (e) => toast(getErrorMessage(e), 'error'),
  });

  const suggestMut = useMutation({
    mutationFn: () => api.post(`/tickets/${ticket!.id}/suggest`),
    onSuccess: (res) => { setMlSuggestion(res.data); toast('ML suggestion fetched', 'success'); },
    onError: (e) => toast(getErrorMessage(e), 'error'),
  });

  const applyMut = useMutation({
    mutationFn: (categoryId: string) => api.post(`/tickets/${ticket!.id}/apply-suggestion`, { categoryId }),
    onSuccess: () => { toast('Category applied', 'success'); setMlSuggestion(null); invalidate(); },
    onError: (e) => toast(getErrorMessage(e), 'error'),
  });

  const handleResolve = async () => {
    if (!resolutionNote.trim()) { toast('Resolution note is required', 'error'); return; }
    updateMut.mutate({ status: 'RESOLVED', resolutionNote });
    setShowResolve(false);
  };

  if (isLoading) return <div className="flex justify-center py-20"><Spinner /></div>;
  if (!ticket) return <div className="text-center py-20" style={{ color: '#94A3B8' }}>Ticket not found</div>;

  // Build option arrays that depend on fetched data
  const categoryOptions = [
    { value: '', label: 'Uncategorized' },
    ...(categories?.map(c => ({ value: c.id, label: c.name })) ?? []),
  ];

  const assigneeOptions = [
    { value: '', label: 'Unassigned' },
    ...(agents?.map(a => ({ value: a.id, label: a.name })) ?? []),
  ];

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div className="flex items-center gap-3">
        <Link to={basePath}><Button variant="ghost" size="icon"><ArrowLeft className="h-4 w-4" /></Button></Link>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-sm font-mono" style={{ color: '#94A3B8' }}>{ticket.ticketNumber}</span>
            <Badge className={statusColor(ticket.status)}>{statusLabel(ticket.status)}</Badge>
            <Badge className={priorityColor(ticket.priority)}>{ticket.priority}</Badge>
            {!ticket.category && <Badge variant="warning">Uncategorized</Badge>}
          </div>
          <h1 className="text-xl font-bold mt-1 truncate" style={{ color: '#F8FAFC' }}>{ticket.title}</h1>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Main content */}
        <div className="lg:col-span-2 space-y-4">
          <Card>
            <CardContent className="p-5">
              <p className="text-sm whitespace-pre-wrap" style={{ color: '#F8FAFC' }}>{ticket.description}</p>
              {ticket.attachments.length > 0 && (
                <div className="mt-4 pt-4 border-t border-border">
                  <p className="text-xs font-medium mb-2 flex items-center gap-1" style={{ color: '#94A3B8' }}>
                    <Paperclip className="h-3 w-3" /> Attachments
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {ticket.attachments.map((a, i) => (
                      <a key={i} href={a} target="_blank" rel="noreferrer"
                        className="text-xs text-primary hover:underline border border-border rounded px-2 py-1">
                        File {i + 1}
                      </a>
                    ))}
                  </div>
                </div>
              )}
            </CardContent>
          </Card>

          {/* ML Suggestion Banner */}
          {!ticket.category && ticket.mlCategory && (
            <Card className="border-yellow-200 dark:border-yellow-800 bg-yellow-50/50 dark:bg-yellow-950/20">
              <CardContent className="p-4">
                <div className="flex items-start justify-between gap-4">
                  <div className="flex items-start gap-2">
                    <Brain className="h-4 w-4 text-yellow-600 mt-0.5 shrink-0" />
                    <div>
                      <p className="text-sm font-medium" style={{ color: '#F8FAFC' }}>ML Suggestion</p>
                      <p className="text-xs" style={{ color: '#94A3B8' }}>
                        Category: <strong>{ticket.mlCategory}</strong> · Confidence: {Math.round((ticket.mlConfidence ?? 0) * 100)}%
                      </p>
                    </div>
                  </div>
                  <div className="flex gap-2 shrink-0">
                    <Button size="sm" variant="outline" onClick={() => suggestMut.mutate()} loading={suggestMut.isPending}>
                      Refresh
                    </Button>
                    {categories && (() => {
                      const cat = categories.find(c => c.name === ticket.mlCategory);
                      return cat ? (
                        <Button size="sm" onClick={() => applyMut.mutate(cat.id)} loading={applyMut.isPending}>
                          Apply
                        </Button>
                      ) : null;
                    })()}
                  </div>
                </div>
              </CardContent>
            </Card>
          )}

          {/* Live ML Suggestion */}
          {mlSuggestion && (
            <Card className="border-blue-200 dark:border-blue-800">
              <CardContent className="p-4 flex items-center justify-between gap-4">
                <div>
                  <p className="text-sm font-medium flex items-center gap-1" style={{ color: '#F8FAFC' }}>
                    <Brain className="h-4 w-4" /> ML Prediction
                  </p>
                  <p className="text-xs" style={{ color: '#94A3B8' }}>
                    <strong>{mlSuggestion.category}</strong> · {Math.round(mlSuggestion.confidence * 100)}% confidence
                  </p>
                </div>
                {categories && (() => {
                  const cat = categories.find(c => c.name === mlSuggestion.category);
                  return cat ? (
                    <Button size="sm" onClick={() => applyMut.mutate(cat.id)}>Apply Category</Button>
                  ) : null;
                })()}
              </CardContent>
            </Card>
          )}

          {/* Comments */}
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-base flex items-center gap-2" style={{ color: '#F8FAFC' }}>
                <MessageSquare className="h-4 w-4" /> Thread
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {ticket.comments?.length === 0 && (
                <p className="text-sm text-center py-4" style={{ color: '#94A3B8' }}>No comments yet</p>
              )}
              {ticket.comments?.map(c => (
                <div key={c.id} className={`rounded-lg p-3 text-sm ${c.isInternal ? 'bg-yellow-50 dark:bg-yellow-950/30 border border-yellow-200 dark:border-yellow-800' : 'bg-muted'}`}>
                  <div className="flex items-center justify-between mb-1">
                    <span className="font-medium text-xs" style={{ color: '#F8FAFC' }}>{c.author.name}</span>
                    <div className="flex items-center gap-2">
                      {c.isInternal && <Badge variant="warning" className="text-[10px]"><Lock className="h-2.5 w-2.5 mr-1" />Internal</Badge>}
                      <span className="text-xs" style={{ color: '#94A3B8' }}>{timeAgo(c.createdAt)}</span>
                    </div>
                  </div>
                  <p className="whitespace-pre-wrap" style={{ color: '#F8FAFC' }}>{c.content}</p>
                </div>
              ))}

              {ticket.status !== 'CLOSED' && (
                <div className="pt-2 space-y-2">
                  <Textarea
                    value={comment}
                    onChange={e => setComment(e.target.value)}
                    placeholder="Add a comment..."
                    rows={3}
                  />
                  <div className="flex items-center justify-between">
                    <label className="flex items-center gap-2 text-xs cursor-pointer" style={{ color: '#94A3B8' }}>
                      <input type="checkbox" checked={isInternal} onChange={e => setIsInternal(e.target.checked)} className="rounded" />
                      Internal note (agents only)
                    </label>
                    <Button size="sm" onClick={() => commentMut.mutate()} loading={commentMut.isPending} disabled={!comment.trim()}>
                      Post Comment
                    </Button>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>

          {/* History */}
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-base flex items-center gap-2" style={{ color: '#F8FAFC' }}>
                <History className="h-4 w-4" /> History
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-2">
                {ticket.history?.map(h => (
                  <div key={h.id} className="flex items-start gap-3 text-xs">
                    <div className="h-1.5 w-1.5 rounded-full bg-border mt-1.5 shrink-0" />
                    <div className="flex-1">
                      <span className="font-medium" style={{ color: '#F8FAFC' }}>{h.actorName}</span>
                      <span style={{ color: '#94A3B8' }}> · {h.details}</span>
                    </div>
                    <span className="shrink-0" style={{ color: '#94A3B8' }}>{formatDateTime(h.createdAt)}</span>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Sidebar */}
        <div className="space-y-4">
          <Card>
            <CardHeader className="pb-2"><CardTitle className="text-sm" style={{ color: '#F8FAFC' }}>Actions</CardTitle></CardHeader>
            <CardContent className="space-y-3">
              {ticket.status === 'OPEN' && (
                <Button className="w-full" size="sm"
                  onClick={() => updateMut.mutate({ status: 'IN_PROGRESS' })}
                  loading={updateMut.isPending}>
                  Start Working
                </Button>
              )}
              {(ticket.status === 'OPEN' || ticket.status === 'IN_PROGRESS') && (
                <Button className="w-full" size="sm" variant="outline"
                  onClick={() => setShowResolve(true)}>
                  Resolve Ticket
                </Button>
              )}
              {!ticket.category && (
                <Button className="w-full" size="sm" variant="outline"
                  onClick={() => suggestMut.mutate()} loading={suggestMut.isPending}>
                  <Brain className="h-3.5 w-3.5 mr-1" /> ML Suggest Category
                </Button>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-2"><CardTitle className="text-sm" style={{ color: '#F8FAFC' }}>Details</CardTitle></CardHeader>
            <CardContent className="space-y-3 text-sm">
              <div>
                <p className="text-xs mb-1" style={{ color: '#94A3B8' }}>Status</p>
                <CustomSelect
                  value={ticket.status}
                  onChange={v => updateMut.mutate({ status: v })}
                  options={STATUS_OPTIONS}
                  placeholder="Select status"
                />
              </div>
              <div>
                <p className="text-xs mb-1" style={{ color: '#94A3B8' }}>Category</p>
                <CustomSelect
                  value={ticket.categoryId ?? ''}
                  onChange={v => updateMut.mutate({ categoryId: v || null })}
                  options={categoryOptions}
                  placeholder="Uncategorized"
                />
              </div>
              <div>
                <p className="text-xs mb-1" style={{ color: '#94A3B8' }}>Assignee</p>
                <CustomSelect
                  value={ticket.assigneeId ?? ''}
                  onChange={v => updateMut.mutate({ assigneeId: v || null })}
                  options={assigneeOptions}
                  placeholder="Unassigned"
                />
              </div>
              <div className="pt-2 border-t border-border space-y-1.5">
                <div className="flex justify-between text-xs">
                  <span style={{ color: '#94A3B8' }}>Submitted by</span>
                  <span className="font-medium" style={{ color: '#F8FAFC' }}>{ticket.creator.name}</span>
                </div>
                <div className="flex justify-between text-xs">
                  <span style={{ color: '#94A3B8' }}>Created</span>
                  <span style={{ color: '#F8FAFC' }}>{timeAgo(ticket.createdAt)}</span>
                </div>
                {ticket.resolvedAt && (
                  <div className="flex justify-between text-xs">
                    <span style={{ color: '#94A3B8' }}>Resolved</span>
                    <span style={{ color: '#F8FAFC' }}>{timeAgo(ticket.resolvedAt)}</span>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Resolve Modal */}
      <Modal open={showResolve} onClose={() => setShowResolve(false)} title="Resolve Ticket">
        <div className="space-y-4">
          <p className="text-sm" style={{ color: '#94A3B8' }}>Provide a resolution note that will be sent to the employee.</p>
          <div className="space-y-1.5">
            <Label>Resolution Note *</Label>
            <Textarea
              value={resolutionNote}
              onChange={e => setResolutionNote(e.target.value)}
              placeholder="Describe how the issue was resolved..."
              rows={5}
            />
          </div>
          <div className="flex gap-3 justify-end">
            <Button variant="outline" onClick={() => setShowResolve(false)}>Cancel</Button>
            <Button onClick={handleResolve} loading={updateMut.isPending}>Mark Resolved</Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}