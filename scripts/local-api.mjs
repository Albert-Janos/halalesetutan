import { Readable } from 'node:stream'
import { readFileSync } from 'node:fs'
import { DatabaseSync } from 'node:sqlite'
import { estimateEndpoint, quoteEndpoint } from '../src/server/api.ts'
import { extremePath, retiredTreatmentPath } from '../src/routes.ts'
import { d1Store } from '../src/server/store.ts'

export function localApi() {
  const attach = server => {
    const sqlite = new DatabaseSync(':memory:')
    sqlite.exec(readFileSync(new URL('../migrations/0001_quote_gate.sql', import.meta.url), 'utf8'))
    const store = d1Store({
      prepare(sql) {
        const statement = sqlite.prepare(sql)
        return {
          bind(...values) {
            return { first: async () => statement.get(...values) ?? null, run: async () => statement.run(...values) }
          },
        }
      },
    })
    server.httpServer?.once('close', () => sqlite.close())
    server.middlewares.use(async (req, res, next) => {
      const [path, query] = (req.url ?? '').split(/\?(.*)/s, 2)
      if ((req.method === 'GET' || req.method === 'HEAD') && (path === retiredTreatmentPath || path + '/' === retiredTreatmentPath)) {
        res.writeHead(301, { Location: extremePath + (query ? '?' + query : '') })
        return res.end()
      }
      if (req.url !== '/api/estimate' && req.url !== '/api/quote') return next()
      try {
        const method = req.method ?? 'GET'
        const secure = req.socket.encrypted || req.headers['x-forwarded-proto'] === 'https'
        const request = new Request(`${secure ? 'https' : 'http'}://${req.headers.host}${req.url}`, {
          method, headers: Object.entries(req.headers).flatMap(([key, value]) =>
            (Array.isArray(value) ? value : [value ?? '']).map(item => [key, item])),
          ...(method === 'GET' || method === 'HEAD' ? {} : { body: Readable.toWeb(req), duplex: 'half' }),
        })
        const result = req.url === '/api/estimate'
          ? await estimateEndpoint(request)
          : await quoteEndpoint(request, process.env, store, req.socket.remoteAddress ?? null)
        res.writeHead(result.status, Object.fromEntries(result.headers))
        res.end(await result.text())
      } catch {
        res.writeHead(500, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' })
        res.end(JSON.stringify({ message: 'A kérés most nem dolgozható fel.' }))
      }
    })
  }
  return { name: 'halalesetutan-local-api', configureServer: attach }
}
