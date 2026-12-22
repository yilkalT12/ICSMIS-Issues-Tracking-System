const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
  console.log('Removing test users...');
  
  const testEmails = [
    'pm@fcsc.com',
    'officer@fcsc.com',
    'developer@fcsc.com',
    'user@fcsc.com',
    'head@fcsc.com',
    'manager@fcsc.com',
  ];

  for (const email of testEmails) {
    try {
      await prisma.user.delete({
        where: { email },
      });
      console.log(`Deleted user: ${email}`);
    } catch (error) {
      console.log(`User not found: ${email}`);
    }
  }

  console.log('Test users removed successfully!');
}

main()
  .catch((e) => {
    console.error('Error removing test users:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
