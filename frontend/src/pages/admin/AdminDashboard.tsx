import React from 'react';
import { useQuery } from '@tanstack/react-query';
import {
  LineChart, Line, BarChart, Bar, PieChart, Pie, Cell,
  XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
} from 'recharts';
import api from '../../lib/api';
import { Card, CardContent, CardHeader, CardTitle, Spinner } from '../../components/ui/index';
import { TicketIcon, Clock, CheckCircle2, FolderOpen, Timer, Users } from 'lucide-react';
import type { AnalyticsSummary } from '../../types';

const COLORS = ['#1e3a5f', '#3b82f6', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6', '#06b6d4'];

function StatCard({ label, value, icon: Icon, color, suffix }: { label: string; value: number | string; icon: React.ElementType; color: string; suffix?: string }) {
  return (
    <Card>
      <CardContent className="p-5 flex items-center gap-4">
        <div className={`h-11 w-11 rounded-xl flex items-center justify-center ${color}`}>
          <Icon className="h-5 w-5" />
        </div>
        <div>
          <p className="text-2xl font-bold">{value}{suffix}</p>
          <p className="text-sm text-muted-foreground">{label}</p>
        </div>
      </CardContent>
    </Card>
  );
}

export default function AdminDashboard() {
  const { data, isLoading } = useQuery<AnalyticsSummary>({
    queryKey: ['analytics'],
    queryFn: () => api.get('/analytics/dashboard').then(r => r.data),
  });

  if (isLoading || !data) return <div className="flex justify-center py-20"><Spinner /></div>;

  const { summary, dailyTickets, byCategory, avgResolutionHours, agentWorkload } = data;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Admin Dashboard</h1>
        <p className="text-muted-foreground text-sm mt-1">System-wide overview and analytics</p>
      </div>

      {/* Summary Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard label="Total Tickets" value={summary.total} icon={TicketIcon} color="bg-blue-100 text-blue-600 dark:bg-blue-900/30" />
        <StatCard label="Open" value={summary.open} icon={Clock} color="bg-yellow-100 text-yellow-600 dark:bg-yellow-900/30" />
        <StatCard label="In Progress" value={summary.inProgress} icon={Timer} color="bg-orange-100 text-orange-600 dark:bg-orange-900/30" />
        <StatCard label="Resolved" value={summary.resolved} icon={CheckCircle2} color="bg-green-100 text-green-600 dark:bg-green-900/30" />
      </div>
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard label="Uncategorized" value={summary.uncategorized} icon={FolderOpen} color="bg-purple-100 text-purple-600 dark:bg-purple-900/30" />
        <StatCard label="Avg. Resolution Time" value={avgResolutionHours} suffix="h" icon={Timer} color="bg-cyan-100 text-cyan-600 dark:bg-cyan-900/30" />
        <StatCard label="Active Agents" value={agentWorkload.length} icon={Users} color="bg-pink-100 text-pink-600 dark:bg-pink-900/30" />
        <StatCard label="Closed" value={summary.closed} icon={CheckCircle2} color="bg-gray-100 text-gray-600 dark:bg-gray-800" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Tickets over time */}
        <Card>
          <CardHeader className="pb-2"><CardTitle className="text-base">Tickets per Day (Last 30 days)</CardTitle></CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={250}>
              <LineChart data={dailyTickets}>
                <CartesianGrid strokeDasharray="3 3" className="opacity-20" />
                <XAxis dataKey="date" tick={{ fontSize: 10 }} tickFormatter={(d) => d.slice(5)} />
                <YAxis tick={{ fontSize: 10 }} allowDecimals={false} />
                <Tooltip />
                <Line type="monotone" dataKey="count" stroke="#1e3a5f" strokeWidth={2} dot={false} name="Tickets" />
              </LineChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        {/* By category */}
        <Card>
          <CardHeader className="pb-2"><CardTitle className="text-base">Tickets by Category</CardTitle></CardHeader>
          <CardContent>
            {byCategory.length === 0 ? (
              <div className="h-[250px] flex items-center justify-center text-muted-foreground text-sm">No categorized tickets yet</div>
            ) : (
              <ResponsiveContainer width="100%" height={250}>
                <PieChart>
                  <Pie
                    data={byCategory}
                    dataKey="count"
                    nameKey="category"
                    cx="50%" cy="50%"
                    outerRadius={80}
                    label={({ category, percent }) => `${category} (${(percent * 100).toFixed(0)}%)`}
                    labelLine={false}
                  >
                    {byCategory.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            )}
          </CardContent>
        </Card>

        {/* Agent workload */}
        <Card className="lg:col-span-2">
          <CardHeader className="pb-2"><CardTitle className="text-base">Agent Workload (Open + In Progress)</CardTitle></CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={250}>
              <BarChart data={agentWorkload}>
                <CartesianGrid strokeDasharray="3 3" className="opacity-20" />
                <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} allowDecimals={false} />
                <Tooltip />
                <Bar dataKey="tickets" fill="#1e3a5f" radius={[4, 4, 0, 0]} name="Active Tickets" />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
