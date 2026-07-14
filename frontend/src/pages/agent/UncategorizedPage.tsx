import { Link } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api from '../../lib/api';
import { Card, CardContent, Badge, Button, Spinner } from '../../components/ui/index';
import { useToast } from '../../components/ui/Toast';
import { priorityColor, timeAgo, getErrorMessage } from '../../utils';
import { Brain, FolderOpen, ExternalLink } from 'lucide-react';
import type { Ticket, Category } from '../../types';

export default function UncategorizedPage() {
  const qc = useQueryClient();
  const { toast } = useToast();

  const { data: tickets, isLoading } = useQuery<Ticket[]>({
    queryKey: ['uncategorized'],
    queryFn: () => api.get('/tickets/uncategorized').then(r => r.data),
  });

  const { data: categories } = useQuery<Category[]>({
    queryKey: ['categories'],
    queryFn: () => api.get('/categories').then(r => r.data),
  });

  const suggestMut = useMutation({
    mutationFn: (ticketId: string) => api.post(`/tickets/${ticketId}/suggest`),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['uncategorized'] }); toast('ML suggestion fetched', 'success'); },
    onError: (e) => toast(getErrorMessage(e), 'error'),
  });

  const applyMut = useMutation({
    mutationFn: ({ ticketId, categoryId }: { ticketId: string; categoryId: string }) =>
      api.post(`/tickets/${ticketId}/apply-suggestion`, { categoryId }),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['uncategorized'] }); toast('Category applied', 'success'); },
    onError: (e) => toast(getErrorMessage(e), 'error'),
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold flex items-center gap-2">
          <FolderOpen className="h-6 w-6 text-yellow-600" /> Uncategorized Tickets
        </h1>
        <p className="text-muted-foreground text-sm mt-1">Review ML suggestions and assign categories</p>
      </div>

      <Card>
        <CardContent className="p-0">
          {isLoading ? (
            <div className="flex justify-center py-10"><Spinner /></div>
          ) : !tickets?.length ? (
            <div className="text-center py-10 text-muted-foreground">
              <FolderOpen className="h-8 w-8 mx-auto mb-2 opacity-30" />
              <p>No uncategorized tickets 🎉</p>
            </div>
          ) : (
            <div className="divide-y divide-border">
              {tickets.map(ticket => {
                const suggestedCat = categories?.find(c => c.name === ticket.mlCategory);
                return (
                  <div key={ticket.id} className="p-4 sm:p-6 space-y-3">
                    <div className="flex items-start justify-between gap-4 flex-wrap">
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 flex-wrap mb-1">
                          <span className="text-xs font-mono text-muted-foreground">{ticket.ticketNumber}</span>
                          <Badge className={priorityColor(ticket.priority)}>{ticket.priority}</Badge>
                        </div>
                        <Link to={`/agent/tickets/${ticket.id}`} className="font-medium hover:text-primary">
                          {ticket.title}
                        </Link>
                        <p className="text-xs text-muted-foreground mt-1 line-clamp-2">{ticket.description}</p>
                        <p className="text-xs text-muted-foreground mt-1">
                          {ticket.creator.name} · {timeAgo(ticket.createdAt)}
                        </p>
                      </div>
                      <Link to={`/agent/tickets/${ticket.id}`}>
                        <Button variant="ghost" size="icon" className="h-8 w-8"><ExternalLink className="h-3.5 w-3.5" /></Button>
                      </Link>
                    </div>

                    <div className="flex items-center gap-3 flex-wrap">
                      {ticket.mlCategory ? (
                        <Badge variant="warning" className="flex items-center gap-1">
                          <Brain className="h-3 w-3" />
                          ML: {ticket.mlCategory} ({Math.round((ticket.mlConfidence ?? 0) * 100)}%)
                        </Badge>
                      ) : (
                        <Badge variant="secondary">No ML suggestion yet</Badge>
                      )}

                      <Button
                        size="sm" variant="outline"
                        onClick={() => suggestMut.mutate(ticket.id)}
                        loading={suggestMut.isPending}
                      >
                        <Brain className="h-3.5 w-3.5 mr-1" /> Suggest
                      </Button>

                      {suggestedCat && (
                        <Button
                          size="sm"
                          onClick={() => applyMut.mutate({ ticketId: ticket.id, categoryId: suggestedCat.id })}
                          loading={applyMut.isPending}
                        >
                          Apply "{suggestedCat.name}"
                        </Button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
