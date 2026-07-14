import AgentTicketDetail from '../agent/AgentTicketDetail';

// Admin shares the detailed ticket view with agents (backend authorizes ADMIN
// for all ticket update routes), but links back to the admin tickets list.
export default function AdminTicketDetail() {
  return <AgentTicketDetail basePath="/admin/tickets" />;
}
