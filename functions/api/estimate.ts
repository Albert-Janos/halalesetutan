import { estimateEndpoint } from '../../src/server/api.ts'

export const onRequest = ({ request }: { request: Request }) => estimateEndpoint(request)
