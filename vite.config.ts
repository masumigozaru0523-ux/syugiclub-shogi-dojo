import { defineConfig, Plugin } from 'vite';
import { fileURLToPath } from 'url';
import { WebSocketServer } from 'ws';
import { setupGameWebSocket } from './server/gameServer.ts';
import { packed } from './server/packed.ts';

function webSocketPlugin(): Plugin {
  return {
    name: 'websocket-game-server',
    configurePreviewServer(server) {
      server.middlewares.use(packed('dist'));
      server.middlewares.use(packed('public'));
    },
    configureServer(server) {
      server.middlewares.use(packed('public'));   // 圧縮して置いてある素材（.gz）
      if (!server.httpServer) return;
      const wss = new WebSocketServer({ noServer: true });
      setupGameWebSocket(wss);

      server.httpServer.on('upgrade', (req, socket, head) => {
        try {
          const pathname = new URL(req.url || '', `http://${req.headers.host}`).pathname;
          if (pathname === '/ws') {
            wss.handleUpgrade(req, socket, head, (ws) => {
              wss.emit('connection', ws, req);
            });
          }
        } catch (e) {
          console.error('WebSocket upgrade error:', e);
        }
      });
    },
  };
}

export default defineConfig(() => {
  return {
    plugins: [webSocketPlugin()],
    build: {
      copyPublicDir: false,
      sourcemap: false,
    },
    resolve: {
      alias: {
        '@': fileURLToPath(new URL('.', import.meta.url)),
      },
    },
    server: {
      host: '0.0.0.0',
      port: 3000,
      allowedHosts: true as const,
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modify—file watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
      // Disable file watching when DISABLE_HMR is true to save CPU during agent edits.
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});

