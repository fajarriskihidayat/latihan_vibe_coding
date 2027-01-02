import { Elysia, t } from 'elysia'
import { authMiddleware } from '../middleware/auth-middleware.js'
import {
  EmailAlreadyExistsError,
  InvalidCredentialsError,
  UnauthorizedError,
  loginUser,
  logoutUser,
  registerUser,
} from '../services/users-service.js'

export const usersRoute = new Elysia({ prefix: '/api/users' })
  .onError(({ code, error, set }) => {
    if (code === 'VALIDATION') {
      set.status = 400
      const firstError = error.all?.[0] as { summary?: string; message?: string } | undefined
      return {
        error: firstError?.summary || firstError?.message || 'Input tidak valid',
      }
    }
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

      try {
        await registerUser(body)
        set.status = 201
        return { data: 'OK' }
      } catch (error) {
        if (error instanceof EmailAlreadyExistsError) {
          set.status = 409
          return { error: error.message }
        }

        console.error(
          'Failed to register user:',
          error instanceof Error ? error.message : 'Unknown error'
        )
        set.status = 500
        return { error: 'Internal server error' }
      }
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

      try {
        const token = await loginUser({
          email: body.email,
          password: body.password,
        })
        set.status = 200
        return { data: token }
      } catch (error) {
        if (error instanceof InvalidCredentialsError) {
          set.status = 401
          return { error: error.message }
        }

        console.error(
          'Failed to login user:',
          error instanceof Error ? error.message : 'Unknown error'
        )
        set.status = 500
        return { error: 'Internal server error' }
      }
    },
    {
      body: t.Object({
        name: t.Optional(t.String()),
        email: t.String({ format: 'email' }),
        password: t.String({ minLength: 1 }),
      }),
    }
  )
  .use(
    new Elysia()
      .use(authMiddleware)
      .get('/current', ({ currentUser, set }) => {
        set.status = 200
        return { data: currentUser }
      })
      .delete('/logout', async ({ authToken, set }) => {
        try {
          await logoutUser(authToken)
          set.status = 200
          return { data: 'OK' }
        } catch (error) {
          if (error instanceof UnauthorizedError) {
            set.status = 401
            return { error: error.message }
          }

          console.error(
            'Failed to logout user:',
            error instanceof Error ? error.message : 'Unknown error'
          )
          set.status = 500
          return { error: 'Internal server error' }
        }
      })
  )
