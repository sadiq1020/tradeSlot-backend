import 'dotenv/config';
import bcrypt from 'bcrypt';
import prisma from '../lib/prisma.js';

export async function seedTrader() {
  console.log('🌱 Starting seedTrader script...');

  const name = process.env.DEFAULT_TRADER_NAME || 'John Trader';
  const email = (process.env.DEFAULT_TRADER_EMAIL || 'trader@tradeslot.com').toLowerCase().trim();
  const rawPassword = process.env.DEFAULT_TRADER_PASSWORD || 'Password123!';
  const phone = process.env.DEFAULT_TRADER_PHONE || '+1234567890';

  const saltRounds = 12;
  const passwordHash = await bcrypt.hash(rawPassword, saltRounds);

  const trader = await prisma.trader.upsert({
    where: { email },
    update: {
      name,
      passwordHash,
      phone,
    },
    create: {
      name,
      email,
      passwordHash,
      phone,
      stripeOnboarded: false,
    },
  });

  console.log('✅ Trader successfully seeded:');
  console.log({
    id: trader.id,
    name: trader.name,
    email: trader.email,
    phone: trader.phone,
    stripeOnboarded: trader.stripeOnboarded,
    createdAt: trader.createdAt,
  });
  console.log(`🔑 Login credentials -> Email: "${email}" | Password: "${rawPassword}"`);
}

seedTrader()
  .then(async () => {
    await prisma.$disconnect();
    process.exit(0);
  })
  .catch(async (err) => {
    console.error('❌ seedTrader error:', err);
    await prisma.$disconnect();
    process.exit(1);
  });
