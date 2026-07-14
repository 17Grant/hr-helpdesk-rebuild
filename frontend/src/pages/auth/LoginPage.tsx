import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { TicketIcon, Eye, EyeOff } from 'lucide-react';
import { useAuthStore } from '../../store/auth.store';
import { Button, Input, Label, Card, CardContent, CardHeader, CardTitle, CardDescription } from '../../components/ui/index';
import { useToast } from '../../components/ui/Toast';
import { getErrorMessage } from '../../utils';

export default function LoginPage() {
  const navigate = useNavigate();
  const { login } = useAuthStore();
  const { toast } = useToast();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPw, setShowPw] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email || !password) { toast('Please enter email and password', 'error'); return; }
    setLoading(true);
    try {
      await login(email, password);
      const role = useAuthStore.getState().user?.role;
      navigate(role === 'ADMIN' ? '/admin' : role === 'HR_AGENT' ? '/agent' : '/employee');
    } catch (err) {
      toast(getErrorMessage(err), 'error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-primary/5 via-background to-primary/10 p-4">
      <div className="w-full max-w-md space-y-6">
        {/* Logo */}
        <div className="flex flex-col items-center gap-3">
          <div className="h-14 w-14 rounded-2xl bg-primary flex items-center justify-center shadow-lg">
            <TicketIcon className="h-7 w-7 text-primary-foreground" />
          </div>
          <div className="text-center">
            <h1 className="text-2xl font-bold">HR Helpdesk</h1>
            <p className="text-muted-foreground text-sm mt-1">Sign in to your account</p>
          </div>
        </div>

        <Card className="shadow-xl">
          <CardHeader className="pb-2">
            <CardTitle className="text-lg">Welcome back</CardTitle>
            <CardDescription>Enter your credentials to continue</CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-1.5">
                <Label htmlFor="email">Email address</Label>
                <Input
                  id="email"
                  type="email"
                  placeholder="you@company.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  autoComplete="email"
                  required
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="password">Password</Label>
                <div className="relative">
                  <Input
                    id="password"
                    type={showPw ? 'text' : 'password'}
                    placeholder="••••••••"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    autoComplete="current-password"
                    required
                    className="pr-10"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPw(!showPw)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                  >
                    {showPw ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>
              <Button type="submit" className="w-full" loading={loading}>
                Sign in
              </Button>
            </form>
          </CardContent>
        </Card>

        {/* Demo credentials */}
        <Card className="bg-muted/50 border-dashed">
          <CardContent className="pt-4 pb-4">
            <p className="text-xs font-medium text-muted-foreground mb-2">Demo accounts:</p>
            <div className="grid grid-cols-1 gap-1 text-xs text-muted-foreground">
              {[
                { role: 'Admin', email: 'admin@company.com', pw: 'Admin@123' },
                { role: 'Agent', email: 'agent1@company.com', pw: 'Agent@123' },
                { role: 'Employee', email: 'emp1@company.com', pw: 'Emp@123' },
              ].map(({ role, email: e, pw }) => (
                <button
                  key={role}
                  type="button"
                  onClick={() => { setEmail(e); setPassword(pw); }}
                  className="text-left hover:text-primary transition-colors py-0.5"
                >
                  <span className="font-medium">{role}:</span> {e} / {pw}
                </button>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
