import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Plus, RefreshCw } from 'lucide-react';
import api from '../../lib/api';
import { Button, Input, Spinner, Card, CardContent } from '../../components/ui/index';
import CustomSelect from '../../components/ui/CustomSelect';
import { TicketRow, EmptyState } from '../../components/tickets/TicketRow';
import type { TicketsResponse } from '../../types';

const STATUS_OPTIONS = [
  { value: '', label: 'All Statuses' },
  { value: 'OPEN', label: 'Open' },
  { value: 'IN_PROGRESS', label: 'In Progress' },
  { value: 'RESOLVED', label: 'Resolved' },
  { value: 'CLOSED', label: 'Closed' },
];

const PRIORITY_OPTIONS = [
  { value: '', label: 'All Priorities' },
  { value: 'HIGH', label: 'High' },
  { value: 'MEDIUM', label: 'Medium' },
  { value: 'LOW', label: 'Low' },
];

export default function EmployeeTicketsPage() {
  const [status, setStatus] = useState('');
  const [priority, setPriority] = useState('');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);

  const { data, isLoading, refetch } = useQuery<TicketsResponse>({
    queryKey: ['my-tickets', status, priority, search, page],
    queryFn: () =>
      api.get('/tickets', { params: { status, priority, search, page, limit: 15 } }).then(r => r.data),
  });

  return (
    <div className="space-y-6 max-w-4xl">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-2xl font-bold" style={{ color: '#F8FAFC' }}>My Tickets</h1>
          <p className="text-sm mt-1" style={{ color: '#94A3B8' }}>
            {data?.pagination.total ?? 0} total tickets
          </p>
        </div>
        <Button asChild>
          <Link to="/employee/new">
            <Plus className="h-4 w-4" />
            New Ticket
          </Link>
        </Button>
      </div>

      {/* Filters */}
      <Card>
        <CardContent className="pt-4 pb-4">
          <div className="flex gap-3 flex-wrap items-center">
            <Input
              placeholder="Search tickets..."
              value={search}
              onChange={e => { setSearch(e.target.value); setPage(1); }}
              className="max-w-xs"
            />
            <CustomSelect
              value={status}
              onChange={v => { setStatus(v); setPage(1); }}
              options={STATUS_OPTIONS}
              placeholder="All Statuses"
              className="w-40"
            />
            <CustomSelect
              value={priority}
              onChange={v => { setPriority(v); setPage(1); }}
              options={PRIORITY_OPTIONS}
              placeholder="All Priorities"
              className="w-40"
            />
            <Button variant="outline" size="icon" onClick={() => refetch()}>
              <RefreshCw className="h-4 w-4" />
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Ticket list */}
      {isLoading ? (
        <div className="flex justify-center py-12"><Spinner /></div>
      ) : !data?.tickets.length ? (
        <EmptyState message="No tickets found. Create your first ticket!" />
      ) : (
        <div className="space-y-2">
          {data.tickets.map(t => (
            <TicketRow key={t.id} ticket={t} linkBase="/employee/tickets" showAssignee />
          ))}
        </div>
      )}

      {/* Pagination */}
      {data && data.pagination.pages > 1 && (
        <div className="flex items-center justify-between">
          <p className="text-sm" style={{ color: '#94A3B8' }}>
            Page {data.pagination.page} of {data.pagination.pages}
          </p>
          <div className="flex gap-2">
            <Button variant="outline" size="sm" onClick={() => setPage(p => p - 1)} disabled={page === 1}>
              Previous
            </Button>
            <Button variant="outline" size="sm" onClick={() => setPage(p => p + 1)} disabled={page >= data.pagination.pages}>
              Next
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}