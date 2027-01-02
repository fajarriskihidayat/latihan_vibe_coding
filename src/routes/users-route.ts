import { Elysia, t } from 'elysia'
import {
  authMiddleware,
  extractBearerToken,
} from '../middleware/auth-middleware.js'
import {
  EmailAlreadyExistsError,
  InvalidCredentialsError,
  UnauthorizedError,
  loginUser,
  logoutUser,
  registerUser,
} from '../services/users-service.js'

function logSafeError(context: string, error: unknown): void {
  const err = error as {
    name?: string
    cause?: { code?: string; errno?: number }
  }
  console.error(context, {
    name: err?.name ?? 'UnknownError',
    code: err?.cause?.code,
    errno: err?.cause?.errno,
  })
}

export const usersRoute = new Elysia({ prefix: '/api/users' })
  .onError(({ code, error, set }) => {
    if (code === 'VALIDATION') {
      set.status = 400
      const firstError = error.all?.[0] as
        | { summary?: string; message?: string }
        | undefined
      return {
        error: firstError?.summary || firstError?.message || 'Input tidak valid',
      }
    }

    if (error instanceof EmailAlreadyExistsError) {
      set.status = 409
      return { error: error.message }
    }

    if (
      error instanceof InvalidCredentialsError ||
      error instanceof UnauthorizedError
    ) {
      set.status = 401
      return { error: error.message }
    }

    logSafeError('Users route error:', error)
    set.status = 500
    return { error: 'Internal server error' }
  })
  .post(
    '/',
    async ({ body, set }) => {
      if (body.name.trim().length === 0) {
        set.status = 400
        return { error: 'Nama tidak boleh kosong' }
      }

      if (body.password.trim().length === 0) {
        set.status = 400
        return { error: 'Password tidak boleh kosong' }
      }

      await registerUser(body)
      set.status = 201
      return { data: 'OK' }
    },
    {
      body: t.Object({
        name: t.String({ minLength: 1 }),
        email: t.String({ format: 'email' }),
        password: t.String({ minLength: 1 }),
      }),
    }
  )
  .post(
    '/login',
    async ({ body, set }) => {
      if (body.password.trim().length === 0) {
        set.status = 400
        return { error: 'Password tidak boleh kosong' }
      }

      const token = await loginUser({
        email: body.email,
        password: body.password,
      })
      set.status = 200
      return { data: token }
    },
    {
      body: t.Object({
        name: t.Optional(t.String()),
        email: t.String({ format: 'email' }),
        password: t.String({ minLength: 1 }),
      }),
    }
  )
  .delete('/logout', async ({ headers, set }) => {
    const token = extractBearerToken(headers.authorization)
    if (!token) {
      throw new UnauthorizedError()
    }

    await logoutUser(token)
    set.status = 200
    return { data: 'OK' }
  })
  .use(
    new Elysia()
      .use(authMiddleware)
      .get('/current', ({ currentUser, set }) => {
        set.status = 200
        return { data: currentUser }
      })
  )
