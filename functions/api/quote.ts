import { quoteEndpoint } from '../../src/server/api.ts'
import type { QuoteEnv } from '../../src/server/api.ts'
import { d1Store } from '../../src/server/store.ts'
import type { QuoteDatabase } from '../../src/server/store.ts'

export const onRequest = ({ request, env }: { request: Request; env: QuoteEnv & { QUOTE_DB?: QuoteDatabase } }) =>
  quoteEndpoint(request, env, env.QUOTE_DB && d1Store(env.QUOTE_DB), request.headers.get('CF-Connecting-IP'))
