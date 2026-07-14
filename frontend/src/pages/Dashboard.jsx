import React from 'react';
import { Ticket, CheckCircle2, Clock3 } from 'lucide-react';
import MetricCard from '../components/dashboard/MetricCard';
import MLStatusCard from '../components/dashboard/MLStatusCard';
import { PrimaryButton, SecondaryButton } from '../components/ui/Button';
import AttachmentCarousel from '../components/ui/AttachmentCarousel';
import BackToTopButton from '../components/ui/BackToTopButton';

export default function Dashboard({ role = 'admin' }) {
  return (
    <div className="min-h-screen bg-background px-6 py-12">
      <div className="mx-auto max-w-5xl">

        <header className="mb-10">
          <h1 className="text-2xl font-bold text-textPrimary">Dashboard overview</h1>
          <p className="mt-1 text-sm text-textMuted">
            A snapshot of open work across the HR helpdesk.
          </p>
        </header>

        <section className="mb-6 grid grid-cols-1 gap-6 md:grid-cols-3">
          <MetricCard label="Total open tickets" value="24" icon={Ticket} trend="+3 since yesterday" />
          <MetricCard label="Resolved today" value="11" icon={CheckCircle2} trend="On pace with weekly average" />
          <MetricCard label="Avg. resolution time" value="6.4h" icon={Clock3} trend="Down 12% this week" />
        </section>

        <section className="mb-10">
          <MLStatusCard />
        </section>

        <section className="mb-10 flex flex-col gap-4 rounded-card bg-surface p-8 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-lg font-semibold text-textPrimary">Have a request to log?</h2>
            <p className="mt-1 text-sm text-textMuted">
              Submit a new ticket or review one that's pending approval.
            </p>
          </div>
          <div className="flex flex-shrink-0 items-center gap-3">
            <SecondaryButton>Review request</SecondaryButton>
            <PrimaryButton>Create new ticket</PrimaryButton>
          </div>
        </section>

        <section className="mb-10">
          <h2 className="mb-4 text-sm font-semibold text-textPrimary">Latest attachment</h2>
          <AttachmentCarousel />
          <p className="mt-3 text-xs text-textMuted">
            HR approval needed before this attachment is shared outside the case.
          </p>
        </section>

      </div>
      <BackToTopButton />
    </div>
  );
}