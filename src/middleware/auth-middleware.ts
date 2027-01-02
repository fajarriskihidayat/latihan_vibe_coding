import { Elysia } from 'elysia'
import {
  UnauthorizedError,
  getCurrentUser,
} from '../services/users-service.js'

export function extractBearerToken(authorizationHeader?: string): string | null {
  if (!authorizationHeader) {
    return null
  }

  const parts = authorizationHeader.trim().split(/\s+/)
  if (
    parts.length !== 2 ||
    parts[0].toLowerCase() !== 'bearer' ||
    parts[1].length === 0
  ) {
    return null
  }

  return parts[1]
}

export const authMiddleware = new Elysia({ name: 'auth-middleware' }).resolve(
  { as: 'scoped' },
  async ({ headers, status }) => {
    const token = extractBearerToken(headers.authorization)
    if (!token) {
      return status(401, { error: 'Unauthorized' })
    }

    try {
      const currentUser = await getCurrentUser(token)
      return { currentUser }
    } catch (error) {
      if (error instanceof UnauthorizedError) {
        return status(401, { error: error.message })
      }

      const err = error as { name?: string; cause?: { code?: string; errno?: number } }
      console.error('Failed to verify authorization:', {
        name: err?.name ?? 'UnknownError',
        code: err?.cause?.code,
        errno: err?.cause?.errno,
      })
      return status(500, { error: 'Internal server error' })
    }
  }
)
