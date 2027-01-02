import { randomUUID } from 'node:crypto'
import bcrypt from 'bcrypt'
import { eq } from 'drizzle-orm'
import { db } from '../db/index.js'
import { sessions, users } from '../db/schema.js'

const SALT_ROUNDS = 10

export interface RegisterUserInput {
  name: string
  email: string
  password: string
}

export class EmailAlreadyExistsError extends Error {
  constructor(message = 'Email sudah terdaftar') {
    super(message)
    this.name = 'EmailAlreadyExistsError'
  }
}

interface MysqlErrorLike {
  code?: string
  errno?: number
  cause?: unknown
}

function isDuplicateEntryError(error: unknown): boolean {
  if (!error || typeof error !== 'object') {
    return false
  }

  const err = error as MysqlErrorLike
  if (err.code === 'ER_DUP_ENTRY' || err.errno === 1062) {
    return true
  }

  if (err.cause && typeof err.cause === 'object') {
    const cause = err.cause as MysqlErrorLike
    return cause.code === 'ER_DUP_ENTRY' || cause.errno === 1062
  }

  return false
}

export async function registerUser(input: RegisterUserInput): Promise<void> {
  const name = input.name.trim()
  const email = input.email.trim().toLowerCase()

  const existingUsers = await db
    .select({ id: users.id })
    .from(users)
    .where(eq(users.email, email))
    .limit(1)

  if (existingUsers.length > 0) {
    throw new EmailAlreadyExistsError()
  }

  const hashedPassword = await bcrypt.hash(input.password, SALT_ROUNDS)

  try {
    await db.insert(users).values({
      name,
      email,
      password: hashedPassword,
    })
  } catch (error) {
    if (isDuplicateEntryError(error)) {
      throw new EmailAlreadyExistsError()
    }
    throw error
  }
}

export interface LoginUserInput {
  email: string
  password: string
}

export class InvalidCredentialsError extends Error {
  constructor(message = 'Email atau Password salah') {
    super(message)
    this.name = 'InvalidCredentialsError'
  }
}

export async function loginUser(input: LoginUserInput): Promise<string> {
  const email = input.email.trim().toLowerCase()

  const existingUsers = await db
    .select({ id: users.id, password: users.password })
    .from(users)
    .where(eq(users.email, email))
    .limit(1)

  if (existingUsers.length === 0) {
    throw new InvalidCredentialsError()
  }

  const user = existingUsers[0]
  const isPasswordValid = await bcrypt.compare(input.password, user.password)

  if (!isPasswordValid) {
    throw new InvalidCredentialsError()
  }

  const token = randomUUID()

  await db.insert(sessions).values({
    token,
    userId: user.id,
  })

  return token
}

export interface CurrentUser {
  id: number
  name: string
  email: string
  created_at: Date
}

export class UnauthorizedError extends Error {
  constructor(message = 'Unauthorized') {
    super(message)
    this.name = 'UnauthorizedError'
  }
}

export async function getCurrentUser(token: string): Promise<CurrentUser> {
  const normalizedToken = token.trim()

  if (normalizedToken.length === 0) {
    throw new UnauthorizedError()
  }

  const rows = await db
    .select({
      id: users.id,
      name: users.name,
      email: users.email,
      created_at: users.createdAt,
    })
    .from(sessions)
    .innerJoin(users, eq(sessions.userId, users.id))
    .where(eq(sessions.token, normalizedToken))
    .limit(1)

  if (rows.length === 0) {
    throw new UnauthorizedError()
  }

  return rows[0]
}

export async function logoutUser(token: string): Promise<void> {
  const normalizedToken = token.trim()

  if (normalizedToken.length === 0) {
    throw new UnauthorizedError()
  }

  const [result] = await db
    .delete(sessions)
    .where(eq(sessions.token, normalizedToken))

  if (result.affectedRows === 0) {
    throw new UnauthorizedError()
  }
}
