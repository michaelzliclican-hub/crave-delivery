import http from 'node:http';
import { createDatabase } from './db/connection.js';
import { initSchema } from './db/schema.js';
import { seedDatabase } from './db/seed.js';
import { createRealtimeHub } from './realtime/socket.js';
import { createApp } from './app.js';

const PORT = Number(process.env.PORT || 4000);

const db = createDatabase();
initSchema(db);
seedDatabase(db);

const httpServer = http.createServer();
const realtime = createRealtimeHub(httpServer);
const app = createApp(db, realtime);

httpServer.on('request', app);

httpServer.listen(PORT, '0.0.0.0', () => {
  console.log(`Crave API + Socket.IO listening on http://localhost:${PORT}`);
});
