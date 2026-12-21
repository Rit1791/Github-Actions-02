import fs from 'node:fs';
import path from 'node:path';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Workaround for Vite 3 decoding `%20` in `server.config.root` inside getHtmlFilename.
function encodedRootHtmlFix() {
  return {
    name: 'encoded-root-html-fix',
    configureServer(server) {
      return () => {
        server.middlewares.use(async (req, res, next) => {
          if (res.writableEnded || !req.url) return next();
          const clean = req.url.split('?')[0].split('#')[0];
          if (clean.endsWith('.html') && req.headers['sec-fetch-dest'] !== 'script') {
            const filename = path.join(server.config.root, decodeURIComponent(clean.slice(1)));
            if (fs.existsSync(filename)) {
              try {
                let html = fs.readFileSync(filename, 'utf-8');
                html = await server.transformIndexHtml(clean, html, req.originalUrl);
                res.statusCode = 200;
                res.setHeader('Content-Type', 'text/html');
                return res.end(html);
              } catch (e) {
                return next(e);
              }
            }
          }
          next();
        });
      };
    },
  };
}

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [react(), encodedRootHtmlFix()],
  server: {
    host: '0.0.0.0',
    port: 5176,
    strictPort: false,
  },
  test: {
    globals: true,
    environment: 'jsdom',
    setupFiles: './src/test/setup.js',
  },
});
