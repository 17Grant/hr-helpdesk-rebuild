import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api from '../../lib/api';
import {
  Card, CardContent, Badge, Button, Input, Label, Spinner,
} from '../../components/ui/index';
import CustomSelect from '../../components/ui/CustomSelect';
import { Modal } from '../../components/ui/Modal';
import { useToast } from '../../components/ui/Toast';
import { getErrorMessage, formatDate } from '../../utils';
import { Plus, Search, Edit2, Ban, CheckCircle, KeyRound } from 'lucide-react';
import type { User } from '../../types';

interface UserFormState {
  id?: string;
  name: string;
  email: string;
  password: string;
  role: string;
  isActive: boolean;
}

const EMPTY_FORM: UserFormState = { name: '', email: '', password: '', role: 'EMPLOYEE', isActive: true };

const ROLE_FILTER_OPTIONS = [
  { value: '', label: 'All Roles' },
  { value: 'EMPLOYEE', label: 'Employee' },
  { value: 'HR_AGENT', label: 'HR Agent' },
  { value: 'ADMIN', label: 'Admin' },
];

const ROLE_FORM_OPTIONS = [
  { value: 'EMPLOYEE', label: 'Employee' },
  { value: 'HR_AGENT', label: 'HR Agent' },
  { value: 'ADMIN', label: 'Admin' },
];

export default function AdminUsersPage() {
  const qc = useQueryClient();
  const { toast } = useToast();
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState<UserFormState>(EMPTY_FORM);
  const [resetPwUser, setResetPwUser] = useState<User | null>(null);
  const [newPassword, setNewPassword] = useState('');

  const { data, isLoading } = useQuery<{ users: User[] }>({
    queryKey: ['users', search, roleFilter],
    queryFn: () => api.get('/users', {
      params: { search: search || undefined, role: roleFilter || undefined, limit: 100 },
    }).then(r => r.data),
  });

  const invalidate = () => qc.invalidateQueries({ queryKey: ['users'] });

  const createMut = useMutation({
    mutationFn: () => api.post('/users', form),
    onSuccess: () => { toast('User created', 'success'); setModalOpen(false); setForm(EMPTY_FORM); invalidate(); },
    onError: (e) => toast(getErrorMessage(e), 'error'),
  });

  const updateMut = useMutation({
    mutationFn: () => api.patch(`/users/${form.id}`, { name: form.name, role: form.role, isActive: form.isActive }),
    onSuccess: () => { toast('User updated', 'success'); setModalOpen(false); setForm(EMPTY_FORM); invalidate(); },
    onError: (e) => toast(getErrorMessage(e), 'error'),
  });

  const toggleActiveMut = useMutation({
    mutationFn: ({ id, isActive }: { id: string; isActive: boolean }) => api.patch(`/users/${id}`, { isActive }),
    onSuccess: () => { toast('User status updated', 'success'); invalidate(); },
    onError: (e) => toast(getErrorMessage(e), 'error'),
  });

  const resetPwMut = useMutation({
    mutationFn: () => api.patch(`/users/${resetPwUser!.id}`, { password: newPassword }),
    onSuccess: () => { toast('Password reset', 'success'); setResetPwUser(null); setNewPassword(''); },
    onError: (e) => toast(getErrorMessage(e), 'error'),
  });

  const openCreate = () => { setForm(EMPTY_FORM); setModalOpen(true); };
  const openEdit = (u: User) => {
    setForm({ id: u.id, name: u.name, email: u.email, password: '', role: u.role, isActive: u.isActive });
    setModalOpen(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (form.id) updateMut.mutate(); else createMut.mutate();
  };

  const roleBadge = (role: string) =>
    ({ ADMIN: 'destructive', HR_AGENT: 'info', EMPLOYEE: 'secondary' }[role] ?? 'secondary') as any;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-2xl font-bold" style={{ color: '#F8FAFC' }}>User Management</h1>
          <p className="text-sm mt-1" style={{ color: '#94A3B8' }}>Create, edit, and manage all system users</p>
        </div>
        <Button onClick={openCreate}><Plus className="h-4 w-4 mr-1" /> Add User</Button>
      </div>

      {/* Filters */}
      <Card>
        <CardContent className="p-4 flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4" style={{ color: '#94A3B8' }} />
            <Input
              placeholder="Search by name or email..."
              value={search}
              onChange={e => setSearch(e.target.value)}
              className="pl-9"
            />
          </div>
          <CustomSelect
            value={roleFilter}
            onChange={setRoleFilter}
            options={ROLE_FILTER_OPTIONS}
            placeholder="All Roles"
            className="sm:w-48"
          />
        </CardContent>
      </Card>

      {/* Table */}
      <Card>
        <CardContent className="p-0 overflow-x-auto">
          {isLoading ? (
            <div className="flex justify-center py-10"><Spinner /></div>
          ) : (
            <table className="w-full text-sm min-w-[700px]">
              <thead className="border-b border-border bg-muted/50">
                <tr>
                  <th className="p-3 text-left">Name</th>
                  <th className="p-3 text-left">Email</th>
                  <th className="p-3 text-left">Role</th>
                  <th className="p-3 text-left">Status</th>
                  <th className="p-3 text-left">Joined</th>
                  <th className="p-3 text-left">Tickets</th>
                  <th className="p-3"></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {data?.users.map(u => (
                  <tr key={u.id} className="hover:bg-muted/30">
                    <td className="p-3 font-medium" style={{ color: '#F8FAFC' }}>{u.name}</td>
                    <td className="p-3" style={{ color: '#94A3B8' }}>{u.email}</td>
                    <td className="p-3"><Badge variant={roleBadge(u.role)}>{u.role.replace('_', ' ')}</Badge></td>
                    <td className="p-3">
                      <Badge variant={u.isActive ? 'success' : 'secondary'}>{u.isActive ? 'Active' : 'Inactive'}</Badge>
                    </td>
                    <td className="p-3 whitespace-nowrap" style={{ color: '#94A3B8' }}>{formatDate(u.createdAt)}</td>
                    <td className="p-3 text-xs" style={{ color: '#94A3B8' }}>
                      {u._count ? `${u._count.ticketsCreated} created · ${u._count.ticketsAssigned} assigned` : '—'}
                    </td>
                    <td className="p-3">
                      <div className="flex items-center gap-1 justify-end">
                        <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => openEdit(u)} title="Edit">
                          <Edit2 className="h-3.5 w-3.5" />
                        </Button>
                        <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => setResetPwUser(u)} title="Reset password">
                          <KeyRound className="h-3.5 w-3.5" />
                        </Button>
                        <Button
                          variant="ghost" size="icon" className="h-8 w-8"
                          onClick={() => toggleActiveMut.mutate({ id: u.id, isActive: !u.isActive })}
                          title={u.isActive ? 'Deactivate' : 'Activate'}
                        >
                          {u.isActive
                            ? <Ban className="h-3.5 w-3.5 text-destructive" />
                            : <CheckCircle className="h-3.5 w-3.5 text-green-600" />}
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </CardContent>
      </Card>

      {/* Create / Edit modal */}
      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title={form.id ? 'Edit User' : 'Add New User'}>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <Label>Full Name</Label>
            <Input value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} required />
          </div>
          <div className="space-y-1.5">
            <Label>Email</Label>
            <Input type="email" value={form.email} onChange={e => setForm(f => ({ ...f, email: e.target.value }))} required disabled={!!form.id} />
          </div>
          {!form.id && (
            <div className="space-y-1.5">
              <Label>Password</Label>
              <Input type="password" value={form.password} onChange={e => setForm(f => ({ ...f, password: e.target.value }))} required minLength={8} />
            </div>
          )}
          <div className="space-y-1.5">
            <Label>Role</Label>
            <CustomSelect
              value={form.role}
              onChange={v => setForm(f => ({ ...f, role: v }))}
              options={ROLE_FORM_OPTIONS}
              placeholder="Select role..."
            />
          </div>
          {form.id && (
            <div className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={form.isActive}
                onChange={e => setForm(f => ({ ...f, isActive: e.target.checked }))}
                className="rounded"
              />
              <Label>Account Active</Label>
            </div>
          )}
          <div className="flex justify-end gap-3 pt-2">
            <Button type="button" variant="outline" onClick={() => setModalOpen(false)}>Cancel</Button>
            <Button type="submit" loading={createMut.isPending || updateMut.isPending}>
              {form.id ? 'Save Changes' : 'Create User'}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Reset password modal */}
      <Modal open={!!resetPwUser} onClose={() => setResetPwUser(null)} title={`Reset Password — ${resetPwUser?.name}`} size="sm">
        <div className="space-y-4">
          <div className="space-y-1.5">
            <Label>New Password</Label>
            <Input type="password" value={newPassword} onChange={e => setNewPassword(e.target.value)} minLength={8} />
          </div>
          <div className="flex justify-end gap-3">
            <Button variant="outline" onClick={() => setResetPwUser(null)}>Cancel</Button>
            <Button onClick={() => resetPwMut.mutate()} loading={resetPwMut.isPending} disabled={newPassword.length < 8}>
              Reset
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}