import bcrypt from 'bcrypt'
import { eq } from 'drizzle-orm'
import { db } from '../db/index.js'
import { users } from '../db/schema.js'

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
