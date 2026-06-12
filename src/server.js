// Express API — Phase 3. Thin HTTP layer over analyze().
//
// IMPLEMENT IN IBM BOB:
//   - Express app, JSON body parsing, permissive CORS for local dev.
//   - POST /api/analyze  body: { text, mode }  → 200 { timeline, contradictions }
//       calls analyze(text, { mode }); 400 on missing text; 500 on errors
//       (return { error: message }).
//   - GET /api/health → { ok: true }.
//   - Export the app; only call app.listen when run directly (so it's importable in tests).
//   - Read PORT from env (default 3001).

import express from 'express';
import cors from 'cors';
import { analyze } from './analyze.js';

const app = express();

// Enable JSON body parsing
app.use(express.json());

// Enable permissive CORS for local dev
app.use(cors());

// GET /api/health - health check endpoint
app.get('/api/health', (req, res) => {
  res.json({ ok: true });
});

// POST /api/analyze - analyze text for continuity contradictions
app.post('/api/analyze', async (req, res) => {
  try {
    const { text, mode } = req.body;
    
    // Validate required text parameter
    if (!text) {
      return res.status(400).json({ error: 'Missing required parameter: text' });
    }
    
    // Call analyze function
    const result = await analyze(text, { mode });
    
    // Return timeline and contradictions
    res.json(result);
  } catch (error) {
    // Return 500 on any errors
    res.status(500).json({ error: error.message });
  }
});

// Export the app for testing
export default app;

// Only start server when run directly (not when imported)
if (import.meta.url === `file://${process.argv[1]}`) {
  const PORT = process.env.PORT || 3001;
  app.listen(PORT, () => {
    console.log(`Server listening on port ${PORT}`);
  });
}

// Made with Bob
