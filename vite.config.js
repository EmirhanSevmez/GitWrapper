import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'

// Yerel geliştirme: /api/wrapped isteğini api/wrapped.js'e verir; GITHUB_TOKEN .env / .env.local'dan gelir.
const devApi = (env) => ({
  name: 'dev-api',
  configureServer(server) {
    if (env.GITHUB_TOKEN) process.env.GITHUB_TOKEN ??= env.GITHUB_TOKEN // atama undefined iken "undefined" yazardı
    server.middlewares.use('/api/wrapped', async (req, res) => {
      try {
        await (await server.ssrLoadModule('/api/wrapped.js')).default(req, res)
      } catch (e) {
        server.config.logger.error(String(e))
        res.statusCode = 500
        res.end('{"code":"NETWORK","message":"Dev API failed"}')
      }
    })
  },
})

export default defineConfig(({ mode }) => ({
  plugins: [react(), devApi(loadEnv(mode, process.cwd(), 'GITHUB_'))],
}))
