// Local / VPS / container entry point. Vercel uses api/index.js instead.
import app from './app.js';
import * as D from './db.js';

const PORT = Number(process.env.PORT) || 3000;
await D.ready();
app.listen(PORT, () => {
  console.log(`Noor store running on http://localhost:${PORT}  (admin: /admin)`);
});
