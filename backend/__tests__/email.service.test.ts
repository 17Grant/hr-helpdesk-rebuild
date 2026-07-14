const sendMailMock = jest.fn().mockResolvedValue({ messageId: 'test-id' });

jest.mock('nodemailer', () => ({
  createTransport: jest.fn(() => ({ sendMail: sendMailMock })),
}));

import {
  sendTicketAssignedToAgent,
  sendTicketResolved,
  sendTestEmail,
} from '../src/services/email.service';

describe('Email service', () => {
  beforeEach(() => {
    sendMailMock.mockClear();
    process.env.SMTP_USER = 'test@company.com';
    process.env.SMTP_PASS = 'testpass';
  });

  it('sends a ticket-assigned email to an agent with correct subject', async () => {
    await sendTicketAssignedToAgent(
      'agent@company.com', 'Sarah Chen', 'TKT-0001', 'Payroll issue', 'Alice Walker', 'HIGH'
    );

    expect(sendMailMock).toHaveBeenCalledTimes(1);
    const call = sendMailMock.mock.calls[0][0];
    expect(call.to).toBe('agent@company.com');
    expect(call.subject).toContain('TKT-0001');
    expect(call.html).toContain('Sarah Chen');
    expect(call.html).toContain('Payroll issue');
  });

  it('sends a resolution email containing the resolution note', async () => {
    await sendTicketResolved('emp@company.com', 'Alice Walker', 'TKT-0001', 'Payroll issue', 'Fixed the payroll deduction.');

    const call = sendMailMock.mock.calls[0][0];
    expect(call.to).toBe('emp@company.com');
    expect(call.html).toContain('Fixed the payroll deduction.');
  });

  it('skips sending when SMTP credentials are not configured', async () => {
    delete process.env.SMTP_USER;
    delete process.env.SMTP_PASS;

    await sendTestEmail('someone@company.com');

    expect(sendMailMock).not.toHaveBeenCalled();
  });
});
