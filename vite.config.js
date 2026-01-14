import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { randomUUID } from 'node:crypto'
import { drawRandomCard, getCardById, shuffledIds } from './netlify/cards-logic.js'

// https://vite.dev/config/
export default defineConfig({
  plugins: [
    react(),
    {
      name: 'deck-api',
      configureServer(server) {
        const decks = new Map()

        const sendJson = (res, statusCode, payload) => {
          res.statusCode = statusCode
          res.setHeader('Content-Type', 'application/json')
          res.setHeader('Cache-Control', 'no-store')
          res.end(JSON.stringify(payload))
        }

        const readBody = (req) =>
          new Promise((resolve) => {
            let body = ''
            req.on('data', (chunk) => {
              body += chunk
            })
            req.on('end', () => {
              if (!body) return resolve({})
              try {
                resolve(JSON.parse(body))
              } catch (error) {
                resolve(null)
              }
            })
          })

        const createDeck = () => {
          const deckId = randomUUID()
          const ids = shuffledIds()
          const [firstId, ...remaining] = ids
          if (remaining.length) {
            decks.set(deckId, remaining)
          } else {
            decks.set(deckId, [])
          }
          return { deckId, card: getCardById(firstId) }
        }

        const drawFromDeck = (deckId) => {
          const deck = decks.get(deckId)
          if (!deck || deck.length === 0) {
            return { exhausted: true }
          }
          const id = deck.shift()
          return { card: getCardById(id) }
        }

        server.middlewares.use('/api/deck', async (req, res, next) => {
          if (req.url && req.url.startsWith('/draw')) {
            return next()
          }
          if (req.method && req.method !== 'POST') {
            return sendJson(res, 405, { error: 'Method not allowed' })
          }

          const payload = createDeck()
          return sendJson(res, 200, payload)
        })

        server.middlewares.use('/api/deck/draw', async (req, res) => {
          if (req.method && req.method !== 'POST') {
            return sendJson(res, 405, { error: 'Method not allowed' })
          }

          const body = await readBody(req)
          if (body === null) {
            return sendJson(res, 400, { error: 'Invalid JSON' })
          }

          const { deckId, allowRedraws } = body
          if (allowRedraws) {
            return sendJson(res, 200, { card: drawRandomCard() })
          }

          if (!deckId) {
            return sendJson(res, 400, { error: 'Missing deckId' })
          }

          const payload = drawFromDeck(deckId)
          return sendJson(res, 200, payload)
        })
      },
    },
  ],
})
