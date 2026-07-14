import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import api from '../../lib/api';
import { Card, CardContent, CardHeader, CardTitle, Badge, Button, Spinner } from '../../components/ui/index';
import CustomSelect from '../../components/ui/CustomSelect';
import { statusColor, statusLabel, priorityColor, timeAgo } from '../../utils';
import { TicketIcon, Clock, AlertCircle, CheckCircle2, Brain, ExternalLink } from 'lucide-react';
import type { Ticket, TicketsResponse } from '../../types';

const AGENT_STATUS_OPTIONS = [
  { value: '', label: 'All Status' },
  { value: 'OPEN', label: 'Open' },
  { value: 'IN_PROGRESS', label: 'In Progress' },
  { value: 'RESOLVED', label: 'Resolved' },
];

function StatCard({ label, value, icon: Icon, color }: {
  label: string; value: number; icon: React.ElementType; color: string;
}) {
  return (
    <Card>
      <CardContent className="p-5 flex items-center gap-4">
        <div className={`h-10 w-10 rounded-xl flex items-center justify-center ${color}`}>
          <Icon className="h-5 w-5" />
        </div>
        <div>
          <p className="text-2xl font-bold" style={{ color: '#F8FAFC' }}>{value}</p>
          <p className="text-sm" style={{ color: '#94A3B8' }}>{label}</p>
        </div>
      </CardContent>
    </Card>
  );
}

export default function AgentDashboard() {
  const [statusFilter, setStatusFilter] = useState('');

  const { data: myTicketsData, isLoading } = useQuery<TicketsResponse>({
    queryKey: ['agentTickets', statusFilter],
    queryFn: () =>
      api.get('/tickets', { params: { status: statusFilter || undefined, limit: 50 } }).then(r => r.data),
    refetchInterval: 30000,
  });

  const { data: uncategorized } = useQuery<Ticket[]>({
    queryKey: ['uncategorized'],
    queryFn: () => api.get('/tickets/uncategorized').then(r => r.data),
    refetchInterval: 30000,
  });

  const tickets = myTicketsData?.tickets ?? [];
  const openCount = tickets.filter(t => t.status === 'OPEN').length;
  const inProgressCount = tickets.filter(t => t.status === 'IN_PROGRESS').length;
  const resolvedCount = tickets.filter(t => t.status === 'RESOLVED').length;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold" style={{ color: '#F8FAFC' }}>Agent Dashboard</h1>
        <p className="text-sm mt-1" style={{ color: '#94A3B8' }}>Manage your assigned tickets</p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard label="Open" value={openCount} icon={TicketIcon} color="bg-blue-100 text-blue-600 dark:bg-blue-900/30" />
        <StatCard label="In Progress" value={inProgressCount} icon={Clock} color="bg-orange-100 text-orange-600 dark:bg-orange-900/30" />
        <StatCard label="Resolved" value={resolvedCount} icon={CheckCircle2} color="bg-green-100 text-green-600 dark:bg-green-900/30" />
        <StatCard label="Uncategorized" value={uncategorized?.length ?? 0} icon={AlertCircle} color="bg-yellow-100 text-yellow-600 dark:bg-yellow-900/30" />
      </div>

      {/* My Tickets */}
      <Card>
        <CardHeader className="flex-row items-center justify-between space-y-0 pb-4">
          <CardTitle className="text-base" style={{ color: '#F8FAFC' }}>My Assigned Tickets</CardTitle>
          <CustomSelect
            value={statusFilter}
            onChange={setStatusFilter}
            options={AGENT_STATUS_OPTIONS}
            placeholder="All Status"
            className="w-40"
          />
        </CardHeader>
        <CardContent className="p-0">
          {isLoading ? (
            <div className="flex justify-center py-10"><Spinner /></div>
          ) : tickets.length === 0 ? (
            <div className="text-center py-10" style={{ color: '#94A3B8' }}>
              <TicketIcon className="h-8 w-8 mx-auto mb-2 opacity-30" />
              <p>No tickets assigned to you</p>
            </div>
          ) : (
            <div className="divide-y divide-border">
              {tickets.map(ticket => (
                <div key={ticket.id} className="px-6 py-4 flex items-start justify-between gap-4 hover:bg-muted/30 transition-colors">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap mb-1">
                      <span className="text-xs font-mono" style={{ color: '#94A3B8' }}>{ticket.ticketNumber}</span>
                      <Badge className={statusColor(ticket.status)}>{statusLabel(ticket.status)}</Badge>
                      <Badge className={priorityColor(ticket.priority)}>{ticket.priority}</Badge>
                      {ticket.mlSuggested && !ticket.category && (
                        <Badge variant="warning" className="flex items-center gap-1">
                          <Brain className="h-3 w-3" /> ML Suggested
                        </Badge>
                      )}
                    </div>
                    <Link to={`/agent/tickets/${ticket.id}`} className="font-medium hover:text-primary truncate block">
                      {ticket.title}
                    </Link>
                    <p className="text-xs mt-0.5" style={{ color: '#94A3B8' }}>
                      {ticket.creator.name} · {timeAgo(ticket.createdAt)}
                      {ticket.category && ` · ${ticket.category.name}`}
                    </p>
                  </div>
                  <Link to={`/agent/tickets/${ticket.id}`}>
                    <Button variant="ghost" size="icon" className="h-8 w-8">
                      <ExternalLink className="h-3.5 w-3.5" />
                    </Button>
                  </Link>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Uncategorized */}
      {(uncategorized?.length ?? 0) > 0 && (
        <Card className="border-yellow-200 dark:border-yellow-800">
          <CardHeader className="flex-row items-center justify-between space-y-0 pb-4">
            <CardTitle className="text-base flex items-center gap-2" style={{ color: '#F8FAFC' }}>
              <AlertCircle className="h-4 w-4 text-yellow-600" />
              Uncategorized Tickets
            </CardTitle>
            <Link to="/agent/uncategorized">
              <Button variant="outline" size="sm">View All</Button>
            </Link>
          </CardHeader>
          <CardContent className="p-0">
            <div className="divide-y divide-border">
              {uncategorized?.slice(0, 5).map(ticket => (
                <div key={ticket.id} className="px-6 py-3 flex items-center justify-between gap-4">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-0.5">
                      <span className="text-xs font-mono" style={{ color: '#94A3B8' }}>{ticket.ticketNumber}</span>
                      {ticket.mlCategory && (
                        <Badge variant="warning" className="text-xs">
                          <Brain className="h-3 w-3 mr-1" />
                          ML: {ticket.mlCategory} ({Math.round((ticket.mlConfidence ?? 0) * 100)}%)
                        </Badge>
                      )}
                    </div>
                    <p className="text-sm font-medium truncate" style={{ color: '#F8FAFC' }}>{ticket.title}</p>
                  </div>
                  <Link to={`/agent/tickets/${ticket.id}`}>
                    <Button variant="outline" size="sm">Review</Button>
                  </Link>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}