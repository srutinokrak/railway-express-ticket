import { isUserRole, type UserRole } from "@/lib/roles"

type AuthAction = "sign-up/email" | "sign-in/email"

export type AuthUser = {
  id: string
  name: string
  email: string
  image: string | null
  role: UserRole
}

type AuthRequestResult =
  | { ok: true }
  | { ok: false; message: string }

function responseMessage(body: unknown) {
  if (typeof body !== "object" || body === null) {
    return undefined
  }

  const record = body as Record<string, unknown>
  if (typeof record.message === "string") {
    return record.message
  }

  if (typeof record.error === "object" && record.error !== null) {
    const error = record.error as Record<string, unknown>
    if (typeof error.message === "string") {
      return error.message
    }
  }

  return undefined
}

function parseSessionUser(body: unknown): AuthUser | null {
  if (body === null) {
    return null
  }

  if (typeof body !== "object") {
    throw new Error("The authentication server returned an invalid session.")
  }

  const user = (body as Record<string, unknown>).user
  if (typeof user !== "object" || user === null) {
    throw new Error("The authentication server returned an invalid session.")
  }

  const record = user as Record<string, unknown>
  if (
    typeof record.id !== "string" ||
    typeof record.email !== "string" ||
    !isUserRole(record.role)
  ) {
    throw new Error("The authentication server returned an invalid session.")
  }

  return {
    id: record.id,
    name: typeof record.name === "string" ? record.name : "",
    email: record.email,
    image: typeof record.image === "string" ? record.image : null,
    role: record.role,
  }
}

export async function getCurrentUser(): Promise<AuthUser | null> {
  let response: Response

  try {
    response = await fetch("/api/auth/get-session", {
      credentials: "same-origin",
      cache: "no-store",
    })
  } catch {
    throw new Error("Could not reach the authentication server. Try again.")
  }

  let body: unknown
  try {
    body = await response.json()
  } catch {
    throw new Error("The authentication server returned an invalid response.")
  }

  if (!response.ok) {
    throw new Error(
      responseMessage(body) ?? "Could not check your account session."
    )
  }

  return parseSessionUser(body)
}

export async function signOutAuth(): Promise<AuthRequestResult> {
  let response: Response

  try {
    response = await fetch("/api/auth/sign-out", {
      method: "POST",
      credentials: "same-origin",
    })
  } catch {
    return {
      ok: false,
      message: "Could not reach the authentication server. Try again.",
    }
  }

  let body: unknown
  try {
    body = await response.json()
  } catch {
    return {
      ok: false,
      message: "The authentication server returned an invalid response.",
    }
  }

  if (!response.ok) {
    return {
      ok: false,
      message: responseMessage(body) ?? "Could not sign out. Try again.",
    }
  }

  return { ok: true }
}

export async function submitAuth(
  action: AuthAction,
  payload: Record<string, string>
): Promise<AuthRequestResult> {
  let response: Response

  try {
    response = await fetch(`/api/auth/${action}`, {
      method: "POST",
      credentials: "same-origin",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    })
  } catch {
    return {
      ok: false,
      message: "Could not reach the authentication server. Try again.",
    }
  }

  let body: unknown
  try {
    body = await response.json()
  } catch {
    return {
      ok: false,
      message: "The authentication server returned an invalid response.",
    }
  }

  if (!response.ok) {
    return {
      ok: false,
      message:
        responseMessage(body) ?? "Authentication failed. Check your details.",
    }
  }

  return { ok: true }
}
