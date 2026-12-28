import { Elysia } from 'elysia'
import { checkDatabaseConnection } from '../db/index.js'

export const baseRoutes = new Elysia()
  .get('/', () => ({
    status: 'ok',
    message: 'ElysiaJS server is running on Node.js',
  }))
  .get('/health', async ({ set }) => {
    const dbStatus = await checkDatabaseConnection()

    if (!dbStatus.connected) {
      set.status = 503
      return {
        status: 'degraded',
        database: 'disconnected',
        error: dbStatus.error,
      }
    }

    return {
      status: 'ok',
      database: 'connected',
    }
  })
