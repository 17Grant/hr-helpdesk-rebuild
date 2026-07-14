import React, { useState, useRef } from 'react';
import { useQuery, useMutation } from '@tanstack/react-query';
import api from '../../lib/api';
import { Card, CardContent, CardHeader, CardTitle, CardDescription, Button, Badge, Spinner } from '../../components/ui/index';
import { useToast } from '../../components/ui/Toast';
import { getErrorMessage, formatDateTime } from '../../utils';
import { Bot, RefreshCw, Upload, CheckCircle2, XCircle, Activity, Database } from 'lucide-react';
import type { MLStatus } from '../../types';

export default function AdminMLPage() {
  const { toast } = useToast();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [retrainResult, setRetrainResult] = useState<{ accuracy: number; f1_score: number; samples: number; message: string } | null>(null);

  const { data: status, isLoading, refetch } = useQuery<MLStatus>({
    queryKey: ['mlStatus'],
    queryFn: () => api.get('/ml/status').then(r => r.data),
    refetchInterval: 30000,
  });

  const retrainMut = useMutation({
    mutationFn: (csvData?: string) => api.post('/ml/retrain', csvData ? { csvData } : {}),
    onSuccess: (res) => {
      setRetrainResult(res.data);
      toast(`Model retrained! Accuracy: ${(res.data.accuracy * 100).toFixed(1)}%`, 'success');
      refetch();
    },
    onError: (e) => toast(getErrorMessage(e), 'error'),
  });

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const csvData = reader.result as string;
      retrainMut.mutate(csvData);
    };
    reader.readAsText(file);
  };

  if (isLoading) return <div className="flex justify-center py-20"><Spinner /></div>;

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-bold flex items-center gap-2">
          <Bot className="h-6 w-6" /> ML Model Settings
        </h1>
        <p className="text-muted-foreground text-sm mt-1">Manage ticket auto-categorization model</p>
      </div>

      {/* Status */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base flex items-center gap-2">
            <Activity className="h-4 w-4" /> Service Status
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex items-center gap-3 mb-4">
            {status?.healthy ? (
              <Badge variant="success" className="flex items-center gap-1"><CheckCircle2 className="h-3.5 w-3.5" /> Online</Badge>
            ) : (
              <Badge variant="destructive" className="flex items-center gap-1"><XCircle className="h-3.5 w-3.5" /> Offline</Badge>
            )}
            <Button size="sm" variant="outline" onClick={() => refetch()}>
              <RefreshCw className="h-3.5 w-3.5 mr-1" /> Refresh
            </Button>
          </div>

          {status?.healthy && status.info?.trained && (
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 pt-4 border-t border-border">
              <div>
                <p className="text-xs text-muted-foreground">Accuracy</p>
                <p className="text-lg font-bold">{((status.info.accuracy ?? 0) * 100).toFixed(1)}%</p>
              </div>
              <div>
                <p className="text-xs text-muted-foreground">F1 Score</p>
                <p className="text-lg font-bold">{((status.info.f1_score ?? 0) * 100).toFixed(1)}%</p>
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Training Samples</p>
                <p className="text-lg font-bold">{status.info.samples}</p>
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Last Trained</p>
                <p className="text-sm font-medium">{status.info.trained_at ? formatDateTime(status.info.trained_at) : '—'}</p>
              </div>
            </div>
          )}

          {status?.healthy && status.info && !status.info.trained && (
            <p className="text-sm text-muted-foreground pt-2">Model has not been trained yet. Click "Retrain" below.</p>
          )}

          {!status?.healthy && (
            <p className="text-sm text-destructive pt-2">
              ⚠️ ML service is unreachable. New tickets without a category will be sent to the admin alert queue.
            </p>
          )}

          {status?.info?.categories && (
            <div className="pt-4 border-t border-border mt-4">
              <p className="text-xs text-muted-foreground mb-2">Recognized Categories</p>
              <div className="flex flex-wrap gap-2">
                {status.info.categories.map(c => <Badge key={c} variant="secondary">{c}</Badge>)}
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Retrain */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base flex items-center gap-2">
            <RefreshCw className="h-4 w-4" /> Retrain Model
          </CardTitle>
          <CardDescription>
            Retrain using the default sample dataset, or upload a new CSV with columns: <code className="bg-muted px-1 rounded">title, description, category</code>
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="flex flex-col sm:flex-row gap-3">
            <Button onClick={() => retrainMut.mutate(undefined)} loading={retrainMut.isPending}>
              <RefreshCw className="h-4 w-4 mr-1" /> Retrain on Default Dataset
            </Button>
            <Button variant="outline" onClick={() => fileInputRef.current?.click()} loading={retrainMut.isPending}>
              <Upload className="h-4 w-4 mr-1" /> Upload CSV & Retrain
            </Button>
            <input ref={fileInputRef} type="file" accept=".csv" className="hidden" onChange={handleFileUpload} />
          </div>

          {retrainResult && (
            <div className="rounded-lg border border-green-200 dark:border-green-800 bg-green-50 dark:bg-green-950/20 p-4 mt-4">
              <p className="text-sm font-medium flex items-center gap-2 mb-2">
                <CheckCircle2 className="h-4 w-4 text-green-600" /> {retrainResult.message}
              </p>
              <div className="grid grid-cols-3 gap-4 text-sm">
                <div><span className="text-muted-foreground">Accuracy:</span> <strong>{(retrainResult.accuracy * 100).toFixed(1)}%</strong></div>
                <div><span className="text-muted-foreground">F1 Score:</span> <strong>{(retrainResult.f1_score * 100).toFixed(1)}%</strong></div>
                <div><span className="text-muted-foreground">Samples:</span> <strong>{retrainResult.samples}</strong></div>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Info */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base flex items-center gap-2">
            <Database className="h-4 w-4" /> How Auto-Categorization Works
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-2 text-sm text-muted-foreground">
          <p>1. When an employee submits a ticket without selecting a category, it's sent to the ML service.</p>
          <p>2. The model predicts the most likely category using TF-IDF + Logistic Regression on the title and description.</p>
          <p>3. If confidence meets the configured threshold (set in System Settings), the category is auto-applied and the ticket is auto-assigned to the least busy agent.</p>
          <p>4. If confidence is below threshold, the ticket remains uncategorized and appears in the agent's "Uncategorized" queue with the ML suggestion shown as a badge.</p>
          <p>5. If the ML service is down, an alert email is sent to the admin and the ticket goes to the unassigned queue.</p>
        </CardContent>
      </Card>
    </div>
  );
}
