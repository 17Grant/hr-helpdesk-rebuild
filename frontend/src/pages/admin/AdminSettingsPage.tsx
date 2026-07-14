import { useState, useEffect } from 'react';
import { useQuery, useMutation } from '@tanstack/react-query';
import api from '../../lib/api';
import { Card, CardContent, CardHeader, CardTitle, CardDescription, Button, Input, Label } from '../../components/ui/index';
import { useToast } from '../../components/ui/Toast';
import { getErrorMessage } from '../../utils';
import { Settings, Mail, Sliders, Send } from 'lucide-react';
import type { AppSettings } from '../../types';

export default function AdminSettingsPage() {
  const { toast } = useToast();
  const [form, setForm] = useState<AppSettings>({
    mlConfidenceThreshold: 0.6, smtpHost: '', smtpPort: 587, smtpUser: '', smtpPass: '', emailFrom: '', maxFileSizeMb: 5,
  });
  const [testEmailAddr, setTestEmailAddr] = useState('');

  const { data, isLoading } = useQuery<AppSettings>({
    queryKey: ['settings'],
    queryFn: () => api.get('/settings').then(r => r.data),
  });

  useEffect(() => {
    if (data) setForm(data);
  }, [data]);

  const saveMut = useMutation({
    mutationFn: () => api.put('/settings', form),
    onSuccess: () => toast('Settings saved', 'success'),
    onError: (e) => toast(getErrorMessage(e), 'error'),
  });

  const testEmailMut = useMutation({
    mutationFn: () => api.post('/settings/test-email', { email: testEmailAddr }),
    onSuccess: () => toast(`Test email sent to ${testEmailAddr}`, 'success'),
    onError: (e) => toast(getErrorMessage(e), 'error'),
  });

  if (isLoading) return null;

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-bold flex items-center gap-2">
          <Settings className="h-6 w-6" /> System Settings
        </h1>
        <p className="text-muted-foreground text-sm mt-1">Configure global application settings</p>
      </div>

      {/* ML Settings */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base flex items-center gap-2"><Sliders className="h-4 w-4" /> ML Configuration</CardTitle>
          <CardDescription>Confidence threshold for auto-categorization</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-1.5">
            <Label>Confidence Threshold: {(form.mlConfidenceThreshold * 100).toFixed(0)}%</Label>
            <input
              type="range" min="0" max="1" step="0.05"
              value={form.mlConfidenceThreshold}
              onChange={e => setForm(f => ({ ...f, mlConfidenceThreshold: parseFloat(e.target.value) }))}
              className="w-full"
            />
            <p className="text-xs text-muted-foreground">
              Tickets with ML confidence below this value remain uncategorized for manual review.
            </p>
          </div>
          <div className="space-y-1.5">
            <Label>Max File Upload Size (MB)</Label>
            <Input
              type="number" min="1" max="20"
              value={form.maxFileSizeMb}
              onChange={e => setForm(f => ({ ...f, maxFileSizeMb: parseInt(e.target.value) }))}
              className="w-32"
            />
          </div>
        </CardContent>
      </Card>

      {/* Email / SMTP */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base flex items-center gap-2"><Mail className="h-4 w-4" /> Email (SMTP) Configuration</CardTitle>
          <CardDescription>Used for ticket notifications and alerts</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label>SMTP Host</Label>
              <Input value={form.smtpHost ?? ''} onChange={e => setForm(f => ({ ...f, smtpHost: e.target.value }))} placeholder="smtp.gmail.com" />
            </div>
            <div className="space-y-1.5">
              <Label>SMTP Port</Label>
              <Input type="number" value={form.smtpPort ?? ''} onChange={e => setForm(f => ({ ...f, smtpPort: parseInt(e.target.value) }))} placeholder="587" />
            </div>
            <div className="space-y-1.5">
              <Label>SMTP Username</Label>
              <Input value={form.smtpUser ?? ''} onChange={e => setForm(f => ({ ...f, smtpUser: e.target.value }))} placeholder="user@company.com" />
            </div>
            <div className="space-y-1.5">
              <Label>SMTP Password</Label>
              <Input type="password" value={form.smtpPass ?? ''} onChange={e => setForm(f => ({ ...f, smtpPass: e.target.value }))} placeholder="••••••••" />
            </div>
            <div className="space-y-1.5 sm:col-span-2">
              <Label>From Address</Label>
              <Input value={form.emailFrom ?? ''} onChange={e => setForm(f => ({ ...f, emailFrom: e.target.value }))} placeholder="HR Helpdesk <no-reply@company.com>" />
            </div>
          </div>

          <div className="pt-4 border-t border-border flex flex-col sm:flex-row gap-2 items-end">
            <div className="space-y-1.5 flex-1 w-full">
              <Label>Send Test Email</Label>
              <Input type="email" value={testEmailAddr} onChange={e => setTestEmailAddr(e.target.value)} placeholder="you@example.com" />
            </div>
            <Button variant="outline" onClick={() => testEmailMut.mutate()} loading={testEmailMut.isPending} disabled={!testEmailAddr}>
              <Send className="h-4 w-4 mr-1" /> Send Test
            </Button>
          </div>
        </CardContent>
      </Card>

      <div className="flex justify-end">
        <Button onClick={() => saveMut.mutate()} loading={saveMut.isPending}>Save Settings</Button>
      </div>
    </div>
  );
}
