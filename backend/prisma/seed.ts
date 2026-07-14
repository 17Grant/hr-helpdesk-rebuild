import { PrismaClient, Role, Priority, TicketStatus } from '@prisma/client';
import * as bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Seeding database...');

  // Seed categories
  const categories = [
    { name: 'Payroll', description: 'Salary, bonuses, deductions, payslips' },
    { name: 'Leave', description: 'Vacation, sick leave, leave balance, approvals' },
    { name: 'Benefits', description: 'Health insurance, retirement, perks' },
    { name: 'Recruitment', description: 'Job postings, interviews, onboarding' },
    { name: 'Complaints', description: 'Workplace issues, harassment, disputes' },
    { name: 'IT Support', description: 'Equipment, software access, technical issues' },
    { name: 'General', description: 'Miscellaneous HR inquiries' },
  ];

  for (const cat of categories) {
    await prisma.category.upsert({
      where: { name: cat.name },
      update: {},
      create: cat,
    });
  }
  console.log('✅ Categories seeded');

  // Seed admin user
  const adminEmail = process.env.SEED_ADMIN_EMAIL || 'admin@company.com';
  const adminPassword = process.env.SEED_ADMIN_PASSWORD || 'Admin@123';
  const adminName = process.env.SEED_ADMIN_NAME || 'System Admin';

  const hashedAdminPw = await bcrypt.hash(adminPassword, 12);
  const admin = await prisma.user.upsert({
    where: { email: adminEmail },
    update: {},
    create: {
      email: adminEmail,
      name: adminName,
      password: hashedAdminPw,
      role: Role.ADMIN,
    },
  });
  console.log(`✅ Admin user: ${adminEmail} / ${adminPassword}`);

  // Seed HR agents
  const agents = [
    { email: 'agent1@company.com', name: 'Sarah Chen', password: 'Agent@123' },
    { email: 'agent2@company.com', name: 'Marcus Johnson', password: 'Agent@123' },
    { email: 'agent3@company.com', name: 'Priya Patel', password: 'Agent@123' },
  ];

  const createdAgents = [];
  for (const agent of agents) {
    const hashed = await bcrypt.hash(agent.password, 12);
    const created = await prisma.user.upsert({
      where: { email: agent.email },
      update: {},
      create: {
        email: agent.email,
        name: agent.name,
        password: hashed,
        role: Role.HR_AGENT,
      },
    });
    createdAgents.push(created);
  }
  console.log('✅ HR Agents seeded: agent1@company.com / Agent@123 (×3)');

  // Seed employees
  const employees = [
    { email: 'emp1@company.com', name: 'Alice Walker', password: 'Emp@123' },
    { email: 'emp2@company.com', name: 'Bob Martinez', password: 'Emp@123' },
    { email: 'emp3@company.com', name: 'Carol White', password: 'Emp@123' },
  ];

  const createdEmployees = [];
  for (const emp of employees) {
    const hashed = await bcrypt.hash(emp.password, 12);
    const created = await prisma.user.upsert({
      where: { email: emp.email },
      update: {},
      create: {
        email: emp.email,
        name: emp.name,
        password: hashed,
        role: Role.EMPLOYEE,
      },
    });
    createdEmployees.push(created);
  }
  console.log('✅ Employees seeded: emp1@company.com / Emp@123 (×3)');

  // Seed sample tickets
  const payrollCat = await prisma.category.findFirst({ where: { name: 'Payroll' } });
  const leaveCat = await prisma.category.findFirst({ where: { name: 'Leave' } });

  const sampleTickets = [
    {
      ticketNumber: 'TKT-001',
      title: 'Missing overtime pay for last month',
      description: 'I worked 20 hours of overtime in February but my payslip does not reflect this. Please review and correct.',
      priority: Priority.HIGH,
      status: TicketStatus.IN_PROGRESS,
      categoryId: payrollCat?.id,
      creatorId: createdEmployees[0].id,
      assigneeId: createdAgents[0].id,
    },
    {
      ticketNumber: 'TKT-002',
      title: 'Annual leave balance not updated',
      description: 'My leave balance shows 5 days but I should have 15 days. The system has not updated since January.',
      priority: Priority.MEDIUM,
      status: TicketStatus.OPEN,
      categoryId: leaveCat?.id,
      creatorId: createdEmployees[1].id,
      assigneeId: createdAgents[1].id,
    },
    {
      ticketNumber: 'TKT-003',
      title: 'Cannot access company email on new laptop',
      description: 'I received my new laptop today but cannot configure Outlook. IT support asked me to submit HR ticket.',
      priority: Priority.LOW,
      status: TicketStatus.OPEN,
      categoryId: null,
      creatorId: createdEmployees[2].id,
      assigneeId: null,
    },
  ];

  let ticketCount = await prisma.ticket.count();
  if (ticketCount === 0) {
    for (const ticket of sampleTickets) {
      await prisma.ticket.create({ data: ticket });
    }
    console.log('✅ Sample tickets seeded');
  }

  // Seed app settings
  await prisma.appSettings.upsert({
    where: { id: 'singleton' },
    update: {},
    create: {
      id: 'singleton',
      mlConfidenceThreshold: 0.6,
      maxFileSizeMb: 5,
    },
  });

  console.log('\n🎉 Database seeded successfully!\n');
  console.log('─'.repeat(50));
  console.log('Login credentials:');
  console.log(`  Admin:    ${adminEmail} / ${adminPassword}`);
  console.log(`  Agent:    agent1@company.com / Agent@123`);
  console.log(`  Employee: emp1@company.com / Emp@123`);
  console.log('─'.repeat(50));
}

main()
  .catch(console.error)
  .finally(() => prisma.$disconnect());
