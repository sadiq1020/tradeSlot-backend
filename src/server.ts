import 'dotenv/config';

import app from './app.js';
import { config } from './config/index.js';

const PORT = config.port || 5000;

const server = app.listen(PORT, () => {
  console.log(`🚀 TradeSlot Backend running on http://localhost:${PORT}`);
  console.log(`⚙️  Environment: ${config.env}`);
});

process.on('SIGTERM', () => {
  console.log('SIGTERM signal received. Closing HTTP server gracefully.');
  server.close(() => {
    console.log('HTTP server closed.');
  });
});
