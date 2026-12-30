// Runs the API on an in-memory database next to Vite, for local work and browser tests: npm run dev
import { createServer } from 'vite';
import { handle } from '../server/routes.js';
import { openTestDatabase } from './database.js';

const db = await openTestDatabase();
const port = Number(process.env.PORT ?? 5173);

const readBody = async (request) => {
  const chunks = [];
  for await (const chunk of request) chunks.push(chunk);
  return Buffer.concat(chunks);
};

const vite = await createServer({
  server: { port, strictPort: true },
  plugins: [{
    name: 'quiz-api',
    configureServer: (server) => {
      server.middlewares.use('/api', async (request, response) => {
        const body = ['GET', 'HEAD'].includes(request.method) ? undefined : await readBody(request);
        const answer = await handle(new Request(`http://localhost/api${request.url}`, { method: request.method, headers: request.headers, body }));
        response.writeHead(answer.status, Object.fromEntries(answer.headers));
        response.end(Buffer.from(await answer.arrayBuffer()));
      });
    },
  }],
});
await vite.listen();
const { rows: [{ link }] } = await db.query('select new_admin_link($1) as link', [`http://localhost:${port}`]);
console.log(`Quiz:  http://localhost:${port}\nAdmin: ${link}`);
