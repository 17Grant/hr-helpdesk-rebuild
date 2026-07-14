import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import api from '../../lib/api';
import { Card, CardContent, Input, Spinner, Badge } from '../../components/ui/index';
import { formatDateTime } from '../../utils';
import { FileText, Search } from 'lucide-react';

interface SystemLog {
  id: string;
  action: string;
  details: string;
  ipAddress?: string;
  createdAt: string;
  user?: { name: string; email: string };
}

const ACTION_COLORS: Record<string, string> = {
  USER_LOGIN: 'info',
  USER_LOGOUT: 'secondary',
  TICKET_CREATED: 'success',
  TICKET_UPDATED: 'info',
  USER_CREATED: 'success',
  USER_UPDATED: 'info',
  USER_DELETED: 'destructive',
  ML_RETRAIN: 'warning',
  SETTINGS_UPDATED: 'warning',
  BULK_ASSIGN: 'info',
};

export default function AdminLogsPage() {
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);

  const { data, isLoading } = useQuery<{ logs: SystemLog[]; pagination: { total: number } }>({
    queryKey: ['logs', search, page],
    queryFn: () => api.get('/analytics/logs', { params: { action: search || undefined, page, limit: 30 } }).then(r => r.data),
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold flex items-center gap-2">
          <FileText className="h-6 w-6" /> System Logs
        </h1>
        <p className="text-muted-foreground text-sm mt-1">Audit trail of all system actions</p>
      </div>

      <Card>
        <CardContent className="p-4">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input placeholder="Filter by action (e.g. LOGIN, TICKET)..." value={search} onChange={e => { setSearch(e.target.value); setPage(1); }} className="pl-9" />
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardContent className="p-0">
          {isLoading ? (
            <div className="flex justify-center py-10"><Spinner /></div>
          ) : !data?.logs.length ? (
            <div className="text-center py-10 text-muted-foreground">No logs found</div>
          ) : (
            <div className="divide-y divide-border">
              {data.logs.map(log => (
                <div key={log.id} className="p-3 sm:p-4 flex items-start gap-3 text-sm">
                  <Badge variant={(ACTION_COLORS[log.action] ?? 'secondary') as any} className="shrink-0 mt-0.5">
                    {log.action.replace(/_/g, ' ')}
                  </Badge>
                  <div className="flex-1 min-w-0">
                    <p>{log.details}</p>
                    <p className="text-xs text-muted-foreground mt-0.5">
                      {log.user?.name ?? 'System'} {log.ipAddress && `· ${log.ipAddress}`}
                    </p>
                  </div>
                  <span className="text-xs text-muted-foreground shrink-0 whitespace-nowrap">{formatDateTime(log.createdAt)}</span>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {data && data.pagination.total > 30 && (
        <div className="flex items-center justify-center gap-2">
          <button disabled={page === 1} onClick={() => setPage(p => p - 1)} className="text-sm px-3 py-1.5 border rounded-md disabled:opacity-50">Previous</button>
          <span className="text-sm text-muted-foreground">Page {page}</span>
          <button onClick={() => setPage(p => p + 1)} className="text-sm px-3 py-1.5 border rounded-md">Next</button>
        </div>
      )}
    </div>
  );
}
