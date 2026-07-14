import { Link } from 'react-router-dom';
import { Clock, Paperclip, MessageSquare, Brain } from 'lucide-react';
import { Badge } from '../ui/index';
import { priorityColor, statusColor, statusLabel, timeAgo } from '../../utils';
import type { Ticket } from '../../types';

export function PriorityBadge({ priority }: { priority: Ticket['priority'] }) {
  return <Badge className={priorityColor(priority)}>{priority}</Badge>;
}

export function StatusBadge({ status }: { status: Ticket['status'] }) {
  return <Badge className={statusColor(status)}>{statusLabel(status)}</Badge>;
}

interface TicketRowProps {
  ticket: Ticket;
  linkBase: string; // e.g. '/employee/tickets' or '/agent/tickets'
  showAssignee?: boolean;
  showCreator?: boolean;
}

export function TicketRow({ ticket, linkBase, showAssignee, showCreator }: TicketRowProps) {
  return (
    <Link
      to={`${linkBase}/${ticket.id}`}
      className="block hover:bg-muted/50 transition-colors rounded-lg border border-border/60 p-4 space-y-2"
    >
      <div className="flex items-start justify-between gap-3 flex-wrap">
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-xs font-mono text-muted-foreground">{ticket.ticketNumber}</span>
            {ticket.mlSuggested && !ticket.categoryId && (
              <span className="flex items-center gap-1 text-xs bg-purple-100 text-purple-700 dark:bg-purple-900/30 dark:text-purple-400 px-2 py-0.5 rounded-full">
                <Brain className="h-3 w-3" />
                ML: {ticket.mlCategory} ({((ticket.mlConfidence ?? 0) * 100).toFixed(0)}%)
              </span>
            )}
          </div>
          <p className="font-medium text-sm mt-1 truncate">{ticket.title}</p>
        </div>
        <div className="flex items-center gap-2 flex-wrap shrink-0">
          <PriorityBadge priority={ticket.priority} />
          <StatusBadge status={ticket.status} />
        </div>
      </div>

      <div className="flex items-center gap-4 text-xs text-muted-foreground flex-wrap">
        {ticket.category && (
          <span className="bg-secondary px-2 py-0.5 rounded-full">{ticket.category.name}</span>
        )}
        {!ticket.categoryId && (
          <span className="bg-orange-100 text-orange-700 dark:bg-orange-900/30 dark:text-orange-400 px-2 py-0.5 rounded-full">Uncategorized</span>
        )}
        {showAssignee && (
          <span>{ticket.assignee ? `Assigned: ${ticket.assignee.name}` : 'Unassigned'}</span>
        )}
        {showCreator && <span>By: {ticket.creator.name}</span>}
        <span className="flex items-center gap-1"><Clock className="h-3 w-3" />{timeAgo(ticket.createdAt)}</span>
        {ticket._count?.comments ? (
          <span className="flex items-center gap-1"><MessageSquare className="h-3 w-3" />{ticket._count.comments}</span>
        ) : null}
        {ticket.attachments?.length ? (
          <span className="flex items-center gap-1"><Paperclip className="h-3 w-3" />{ticket.attachments.length}</span>
        ) : null}
      </div>
    </Link>
  );
}

export function EmptyState({ message = 'No tickets found' }: { message?: string }) {
  return (
    <div className="text-center py-16 text-muted-foreground">
      <div className="inline-flex h-12 w-12 items-center justify-center rounded-full bg-muted mb-3">
        <MessageSquare className="h-6 w-6" />
      </div>
      <p className="text-sm">{message}</p>
    </div>
  );
}
