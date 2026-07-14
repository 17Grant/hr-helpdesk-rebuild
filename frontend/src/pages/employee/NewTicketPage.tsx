import React, { useState, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Upload, X, FileText } from 'lucide-react';
import api from '../../lib/api';
import { Button, Input, Label, Textarea, Card, CardContent, CardHeader, CardTitle } from '../../components/ui/index';
import CustomSelect from '../../components/ui/CustomSelect';
import { useToast } from '../../components/ui/Toast';
import { getErrorMessage } from '../../utils';
import type { Category } from '../../types';

const PRIORITY_OPTIONS = [
  { value: 'LOW', label: 'Low' },
  { value: 'MEDIUM', label: 'Medium' },
  { value: 'HIGH', label: 'High' },
];

export default function NewTicketPage() {
  const navigate = useNavigate();
  const { toast } = useToast();
  const fileRef = useRef<HTMLInputElement>(null);
  const [loading, setLoading] = useState(false);
  const [files, setFiles] = useState<File[]>([]);
  const [form, setForm] = useState({
    title: '', description: '', priority: 'MEDIUM', categoryId: '',
  });

  const { data: categories } = useQuery<Category[]>({
    queryKey: ['categories'],
    queryFn: () => api.get('/categories').then(r => r.data),
  });

  // Build category options dynamically — first entry is the ML auto-detect option
  const categoryOptions = [
    { value: '', label: 'Auto-detect (ML)' },
    ...(categories?.map(c => ({ value: c.id, label: c.name })) ?? []),
  ];

  const handleFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selected = Array.from(e.target.files || []);
    const maxMb = 5;
    const valid = selected.filter(f => f.size <= maxMb * 1024 * 1024);
    if (valid.length < selected.length) toast(`Some files exceed ${maxMb}MB limit`, 'error');
    setFiles(prev => [...prev, ...valid].slice(0, 5));
  };

  const removeFile = (i: number) => setFiles(prev => prev.filter((_, idx) => idx !== i));

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.title.trim() || !form.description.trim()) {
      toast('Title and description are required', 'error');
      return;
    }
    setLoading(true);
    try {
      const fd = new FormData();
      fd.append('title', form.title);
      fd.append('description', form.description);
      fd.append('priority', form.priority);
      if (form.categoryId) fd.append('categoryId', form.categoryId);
      files.forEach(f => fd.append('attachments', f));

      const { data } = await api.post('/tickets', fd, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      toast('Ticket submitted successfully!', 'success');
      navigate(`/employee/tickets/${data.id}`);
    } catch (err) {
      toast(getErrorMessage(err), 'error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-2xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold" style={{ color: '#F8FAFC' }}>Create New Ticket</h1>
        <p className="text-sm mt-1" style={{ color: '#94A3B8' }}>
          Describe your issue and we'll route it to the right HR agent.
        </p>
      </div>

      <form onSubmit={handleSubmit}>
        <Card>
          <CardHeader>
            <CardTitle className="text-base" style={{ color: '#F8FAFC' }}>Ticket Details</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">

            <div className="space-y-1.5">
              <Label htmlFor="title">
                Title <span className="text-destructive">*</span>
              </Label>
              <Input
                id="title"
                placeholder="Brief summary of your issue"
                value={form.title}
                onChange={e => setForm({ ...form, title: e.target.value })}
                maxLength={200}
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="desc">
                Description <span className="text-destructive">*</span>
              </Label>
              <Textarea
                id="desc"
                placeholder="Provide as much detail as possible..."
                rows={6}
                value={form.description}
                onChange={e => setForm({ ...form, description: e.target.value })}
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label>Priority</Label>
                <CustomSelect
                  value={form.priority}
                  onChange={v => setForm({ ...form, priority: v })}
                  options={PRIORITY_OPTIONS}
                  placeholder="Select priority"
                />
              </div>

              <div className="space-y-1.5">
                <Label>Category (optional)</Label>
                <CustomSelect
                  value={form.categoryId}
                  onChange={v => setForm({ ...form, categoryId: v })}
                  options={categoryOptions}
                  placeholder="Auto-detect (ML)"
                />
                <p className="text-xs" style={{ color: '#94A3B8' }}>
                  Leave blank for AI-powered categorization
                </p>
              </div>
            </div>

            {/* File upload */}
            <div className="space-y-1.5">
              <Label>Attachments (max 5 files, 5MB each)</Label>
              <div
                className="border-2 border-dashed rounded-2xl p-6 text-center cursor-pointer transition-colors"
                style={{ borderColor: 'rgba(255,255,255,0.08)' }}
                onClick={() => fileRef.current?.click()}
                onMouseEnter={e => {
                  (e.currentTarget as HTMLElement).style.borderColor = 'rgba(234,88,12,0.4)';
                  (e.currentTarget as HTMLElement).style.background = 'rgba(234,88,12,0.04)';
                }}
                onMouseLeave={e => {
                  (e.currentTarget as HTMLElement).style.borderColor = 'rgba(255,255,255,0.08)';
                  (e.currentTarget as HTMLElement).style.background = 'transparent';
                }}
              >
                <Upload className="h-8 w-8 mx-auto mb-2" style={{ color: '#94A3B8' }} />
                <p className="text-sm" style={{ color: '#94A3B8' }}>Click to upload or drag files here</p>
                <p className="text-xs mt-1" style={{ color: '#94A3B8' }}>PDF, images, Word, Excel supported</p>
                <input ref={fileRef} type="file" multiple className="hidden" onChange={handleFile} />
              </div>

              {files.length > 0 && (
                <div className="space-y-1 mt-2">
                  {files.map((f, i) => (
                    <div
                      key={i}
                      className="flex items-center justify-between rounded-2xl px-3 py-2 text-sm"
                      style={{ background: '#151F32' }}
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <FileText className="h-4 w-4 shrink-0" style={{ color: '#94A3B8' }} />
                        <span className="truncate" style={{ color: '#F8FAFC' }}>{f.name}</span>
                        <span className="text-xs shrink-0" style={{ color: '#94A3B8' }}>
                          ({(f.size / 1024).toFixed(0)}KB)
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => removeFile(i)}
                        className="ml-2 transition-colors"
                        style={{ color: '#94A3B8' }}
                        onMouseEnter={e => (e.currentTarget as HTMLElement).style.color = '#EF4444'}
                        onMouseLeave={e => (e.currentTarget as HTMLElement).style.color = '#94A3B8'}
                      >
                        <X className="h-4 w-4" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="flex gap-3 pt-2">
              <Button type="submit" loading={loading} className="flex-1 sm:flex-none">
                Submit Ticket
              </Button>
              <Button type="button" variant="outline" onClick={() => navigate(-1)}>
                Cancel
              </Button>
            </div>

          </CardContent>
        </Card>
      </form>
    </div>
  );
}