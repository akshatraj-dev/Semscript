import 'dotenv/config';
import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { generateExamFromSources } from './src/server/gemini';
import { validateGenerationInput } from './src/utils/examLogic';
import type { GenerationRequest } from './src/types/exam';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const IS_PROD = process.env.NODE_ENV === 'production';

async function startServer() {
  const app = express();

  app.use(express.json({ limit: '25mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok', database: 'cloud-firestore' });
  });

  app.post('/api/generate', async (req, res) => {
    try {
      const body = req.body as Partial<GenerationRequest>;
      const requestPayload: GenerationRequest = {
        courseTitle: typeof body.courseTitle === 'string' ? body.courseTitle : '',
        sourceText: typeof body.sourceText === 'string' ? body.sourceText : '',
        files: Array.isArray(body.files) ? body.files : [],
        questionCount: Number(body.questionCount) || 5,
        marksMode:
          body.marksMode === '10' ||
          body.marksMode === '15' ||
          body.marksMode === '20' ||
          body.marksMode === 'mixed'
            ? body.marksMode
            : '15',
        difficulty:
          body.difficulty === 'undergraduate' ||
          body.difficulty === 'honors' ||
          body.difficulty === 'applied'
            ? body.difficulty
            : 'undergraduate',
        includeNotes: body.includeNotes !== false,
      };

      const validation = validateGenerationInput(requestPayload);
      if (!validation.valid) {
        res.status(400).json({ error: validation.error });
        return;
      }

      const paper = await generateExamFromSources(requestPayload);
      res.json({ paper });
    } catch (error: unknown) {
      const message =
        error instanceof Error
          ? error.message
          : 'An unexpected error occurred while generating the examination paper.';
      res.status(500).json({ error: message });
    }
  });

  const distPath = path.resolve(__dirname, 'dist');

  if (!IS_PROD) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else if (fs.existsSync(distPath)) {
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`SemScript server listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
