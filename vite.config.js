import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { spawn } from 'node:child_process'

const API_PORT = process.env.API_PORT || '8711'
const apiProxy = { '/api': `http://127.0.0.1:${API_PORT}` }

// Runs the Python API next to `vite` and `vite preview`, so one command serves the whole app.
const pythonApi = () => {
  let child = null
  const start = (server) => {
    if (child) return
    child = spawn(process.env.PYTHON || 'python3', ['-m', 'server'], {
      env: { ...process.env, API_PORT },
      stdio: 'inherit',
    })
    child.on('exit', () => {
      child = null
    })
    const stop = () => child?.kill()
    server.httpServer?.on('close', stop)
    process.once('exit', stop)
    // Node exits on SIGINT/SIGHUP without running 'exit' handlers: stop the API, then let the signal through.
    for (const signal of ['SIGINT', 'SIGHUP']) {
      process.once(signal, () => {
        stop()
        process.kill(process.pid, signal)
      })
    }
  }
  return {
    name: 'python-api',
    configureServer: start,
    configurePreviewServer: start,
  }
}

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), pythonApi()],
  server: { proxy: apiProxy },
  preview: { proxy: apiProxy },
})
