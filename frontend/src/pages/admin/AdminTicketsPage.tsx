import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api from '../../lib/api';
import {
  Card, CardContent, Badge, Button, Input, Spinner,
} from '../../components/ui/index';
import CustomSelect from '../../components/ui/CustomSelect';
import { useToast } from '../../components/ui/Toast';
import {
  statusColor, statusLabel, priorityColor, timeAgo, getErrorMessage,
} from '../../utils';
import { Search, ExternalLink, Users as UsersIcon } from 'lucide-react';
import type { TicketsResponse, User, Category } from '../../types';

const STATUS_OPTIONS = [
  { value: '', label: 'All Status' },
  { value: 'OPEN', label: 'Open' },
  { value: 'IN_PROGRESS', label: 'In Progress' },
  { value: 'RESOLVED', label: 'Resolved' },
  { value: 'CLOSED', label: 'Closed' },
];

const PRIORITY_OPTIONS = [
  { value: '', label: 'All Priorities' },
  { value: 'LOW', label: 'Low' },
  { value: 'MEDIUM', label: 'Medium' },
  { value: 'HIGH', label: 'High' },
];

export default function AdminTicketsPage() {
  const qc = useQueryClient();
  const { toast } = useToast();
  const [status, setStatus] = useState('');
  const [priority, setPriority] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [selected, setSelected] = useState<string[]>([]);
  const [bulkAgent, setBulkAgent] = useState('');

  const { data, isLoading } = useQuery<TicketsResponse>({
    queryKey: ['adminTickets', status, priority, categoryId, search, page],
    queryFn: () => api.get('/tickets', {
      params: {
        status: status || undefined, priority: priority || undefined,
        categoryId: categoryId || undefined, search: search || undefined,
        page, limit: 15,
      },
    }).then(r => r.data),
  });

  const { data: categories } = useQuery<Category[]>({
    queryKey: ['categories'],
    queryFn: () => api.get('/categories').then(r => r.data),
  });

  const { data: agents } = useQuery<User[]>({
    queryKey: ['agents'],
    queryFn: () => api.get('/users/agents').then(r => r.data),
  });

  const bulkAssignMut = useMutation({
    mutationFn: () => api.post('/tickets/bulk-assign', { ticketIds: selected, assigneeId: bulkAgent }),
    onSuccess: (res) => {
      toast(res.data.message, 'success');
      setSelected([]);
      setBulkAgent('');
      qc.invalidateQueries({ queryKey: ['adminTickets'] });
    },
    onError: (e) => toast(getErrorMessage(e), 'error'),
  });

  const tickets = data?.tickets ?? [];
  const allSelected = tickets.length > 0 && selected.length === tickets.length;
  const toggleAll = () => setSelected(allSelected ? [] : tickets.map(t => t.id));
  const toggleOne = (id: string) => setSelected(s => s.includes(id) ? s.filter(x => x !== id) : [...s, id]);

  // Build category options dynamically from API
  const categoryOptions = [
    { value: '', label: 'All Categories' },
    ...(categories?.map(c => ({ value: c.id, label: c.name })) ?? []),
    { value: 'uncategorized', label: 'Uncategorized' },
  ];

  // Build agent options for bulk assign
  const agentOptions = [
    { value: '', label: 'Select agent...' },
    ...(agents?.map(a => ({ value: a.id, label: a.name })) ?? []),
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold" style={{ color: '#F8FAFC' }}>All Tickets</h1>
        <p className="text-sm mt-1" style={{ color: '#94A3B8' }}>View and manage every ticket in the system</p>
      </div>

      {/* Filters */}
      <Card>
        <CardContent className="p-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4" style={{ color: '#94A3B8' }} />
              <Input
                placeholder="Search title or #..."
                value={search}
                onChange={e => { setSearch(e.target.value); setPage(1); }}
                className="pl-9"
              />
            </div>
            <CustomSelect
              value={status}
              onChange={v => { setStatus(v); setPage(1); }}
              options={STATUS_OPTIONS}
              placeholder="All Status"
            />
            <CustomSelect
              value={priority}
              onChange={v => { setPriority(v); setPage(1); }}
              options={PRIORITY_OPTIONS}
              placeholder="All Priorities"
            />
            <CustomSelect
              value={categoryId}
              onChange={v => { setCategoryId(v); setPage(1); }}
              options={categoryOptions}
              placeholder="All Categories"
            />
            <Button
              variant="outline"
              onClick={() => { setStatus(''); setPriority(''); setCategoryId(''); setSearch(''); setPage(1); }}
            >
              Clear Filters
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Bulk assign bar */}
      {selected.length > 0 && (
        <Card className="border-primary/30 bg-primary/5">
          <CardContent className="p-4 flex items-center justify-between flex-wrap gap-3">
            <div className="flex items-center gap-2 text-sm font-medium" style={{ color: '#F8FAFC' }}>
              <UsersIcon className="h-4 w-4" /> {selected.length} ticket(s) selected
            </div>
            <div className="flex items-center gap-2">
              <CustomSelect
                value={bulkAgent}
                onChange={setBulkAgent}
                options={agentOptions}
                placeholder="Select agent..."
                className="w-48"
              />
              <Button size="sm" disabled={!bulkAgent} onClick={() => bulkAssignMut.mutate()} loading={bulkAssignMut.isPending}>
                Assign
              </Button>
              <Button size="sm" variant="ghost" onClick={() => setSelected([])}>Cancel</Button>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Table */}
      <Card>
        <CardContent className="p-0 overflow-x-auto">
          {isLoading ? (
            <div className="flex justify-center py-10"><Spinner /></div>
          ) : !tickets.length ? (
            <div className="text-center py-10" style={{ color: '#94A3B8' }}>No tickets found</div>
          ) : (
            <table className="w-full text-sm min-w-[800px]">
              <thead className="border-b border-border bg-muted/50">
                <tr>
                  <th className="p-3 text-left w-10">
                    <input type="checkbox" checked={allSelected} onChange={toggleAll} className="rounded" />
                  </th>
                  <th className="p-3 text-left">Ticket</th>
                  <th className="p-3 text-left">Status</th>
                  <th className="p-3 text-left">Priority</th>
                  <th className="p-3 text-left">Category</th>
                  <th className="p-3 text-left">Assignee</th>
                  <th className="p-3 text-left">Created</th>
                  <th className="p-3"></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {tickets.map(t => (
                  <tr key={t.id} className="hover:bg-muted/30">
                    <td className="p-3">
                      <input type="checkbox" checked={selected.includes(t.id)} onChange={() => toggleOne(t.id)} className="rounded" />
                    </td>
                    <td className="p-3">
                      <p className="font-mono text-xs" style={{ color: '#94A3B8' }}>{t.ticketNumber}</p>
                      <Link to={`/admin/tickets/${t.ticketNumber}`} className="font-medium hover:text-primary line-clamp-1">{t.title}</Link>
                      <p className="text-xs" style={{ color: '#94A3B8' }}>{t.creator.name}</p>
                    </td>
                    <td className="p-3"><Badge className={statusColor(t.status)}>{statusLabel(t.status)}</Badge></td>
                    <td className="p-3"><Badge className={priorityColor(t.priority)}>{t.priority}</Badge></td>
                    <td className="p-3">{t.category?.name ?? <Badge variant="warning">Uncategorized</Badge>}</td>
                    <td className="p-3">{t.assignee?.name ?? <span style={{ color: '#94A3B8' }}>—</span>}</td>
                    <td className="p-3 whitespace-nowrap" style={{ color: '#94A3B8' }}>{timeAgo(t.createdAt)}</td>
                    <td className="p-3">
                      <Link to={`/admin/tickets/${t.ticketNumber}`}>
                        <Button variant="ghost" size="icon" className="h-8 w-8"><ExternalLink className="h-3.5 w-3.5" /></Button>
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </CardContent>
      </Card>

      {/* Pagination */}
      {data && data.pagination.pages > 1 && (
        <div className="flex items-center justify-center gap-2">
          <Button variant="outline" size="sm" disabled={page === 1} onClick={() => setPage(p => p - 1)}>Previous</Button>
          <span className="text-sm" style={{ color: '#94A3B8' }}>Page {page} of {data.pagination.pages}</span>
          <Button variant="outline" size="sm" disabled={page === data.pagination.pages} onClick={() => setPage(p => p + 1)}>Next</Button>
        </div>
      )}
    </div>
  );
}