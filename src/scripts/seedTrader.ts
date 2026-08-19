import 'dotenv/config';

export async function seedTrader() {
  console.log('🌱 Starting seedTrader script...');
  // Logic will hash password and upsert default Trader once Prisma schema is migrated
  console.log('✅ seedTrader completed.');
}

seedTrader()
  .then(() => process.exit(0))
  .catch((err) => {
    console.error('❌ seedTrader error:', err);
    process.exit(1);
  });
