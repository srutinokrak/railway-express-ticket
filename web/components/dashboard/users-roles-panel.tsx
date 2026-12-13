"use client"

import Image from "next/image"
import { useRouter } from "next/navigation"
import { RefreshCw, ShieldCheck } from "lucide-react"
import { useCallback, useState } from "react"

import {
  parseAdminUsers,
  parseAdminUser,
  type AdminUser,
} from "@/lib/admin-users"
import { isUserRole, USER_ROLES, type UserRole } from "@/lib/roles"

const ROLE_LABELS: Record<UserRole, string> = {
  PASSENGER: "Passenger",
  OPERATOR: "Operator",
  ADMIN: "Admin",
}

const ROLE_CLASSES: Record<UserRole, string> = {
  PASSENGER: "border-[#cfd5df] bg-white text-[#5c687b]",
  OPERATOR: "border-[#a9c5e5] bg-[#edf4fc] text-[#294f7d]",
  ADMIN: "border-[#cbd899] bg-[#f2f6e5] text-[#4f6225]",
}

function responseMessage(body: unknown, fallback: string) {
  if (typeof body !== "object" || body === null) {
    return fallback
  }

  const error = (body as Record<string, unknown>).error
  if (
    typeof error === "object" &&
    error !== null &&
    typeof (error as Record<string, unknown>).message === "string"
  ) {
    return (error as Record<string, string>).message
  }

  return fallback
}

function UserAvatar({ user }: { user: AdminUser }) {
  const [imageFailed, setImageFailed] = useState(false)
  const initials =
    user.name
      .trim()
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => Array.from(part)[0] ?? "")
      .join("")
      .toUpperCase() || "U"

  if (!user.image || imageFailed) {
    return (
      <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-[#edf0f4] text-xs font-semibold text-[#33445f]">
        {initials}
      </span>
    )
  }

  return (
    <Image
      src={user.image}
      alt=""
      width={36}
      height={36}
      unoptimized
      onError={() => setImageFailed(true)}
      className="size-9 shrink-0 rounded-full object-cover"
    />
  )
}

export default function UsersRolesPanel({
  initialUsers,
  initialError,
  currentUserEmail,
}: {
  initialUsers: AdminUser[]
  initialError: string | null
  currentUserEmail: string
}) {
  const router = useRouter()
  const [users, setUsers] = useState(initialUsers)
  const [loading, setLoading] = useState(false)
  const [loadError, setLoadError] = useState(initialError ?? "")
  const [notice, setNotice] = useState("")

  const loadUsers = useCallback(async () => {
    setLoading(true)
    setLoadError("")
    setNotice("")

    try {
      const response = await fetch("/api/v1/admin/users", {
        headers: { accept: "application/json" },
        cache: "no-store",
      })
      const body: unknown = await response.json().catch(() => null)

      if (!response.ok) {
        throw new Error(responseMessage(body, "Could not load user accounts."))
      }

      setUsers(parseAdminUsers(body))
    } catch (error) {
      setLoadError(
        error instanceof Error ? error.message : "Could not load user accounts."
      )
    } finally {
      setLoading(false)
    }
  }, [])

  function handleSaved(user: AdminUser) {
    setUsers((current) =>
      current.map((row) => (row.id === user.id ? user : row))
    )
    setNotice(`${user.name}'s role is now ${ROLE_LABELS[user.role]}.`)

    if (user.email === currentUserEmail) {
      router.refresh()
    }
  }

  return (
    <div className="mt-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-[#667389]" aria-live="polite">
          {loading
            ? "Loading accounts..."
            : `${users.length} account${users.length === 1 ? "" : "s"}`}
        </p>
        <button
          type="button"
          onClick={() => void loadUsers()}
          disabled={loading}
          className="flex items-center gap-2 border border-[#cfd5df] bg-white px-3 py-2 text-sm font-medium text-[#24334b] outline-none hover:border-[#8799b4] focus-visible:ring-2 focus-visible:ring-[#4b78aa] disabled:cursor-wait disabled:opacity-60"
        >
          <RefreshCw
            aria-hidden="true"
            className={`size-4 ${loading ? "animate-spin" : ""}`}
          />
          Refresh
        </button>
      </div>

      {notice ? (
        <p
          role="status"
          aria-live="polite"
          className="mt-4 border border-[#cbd899] bg-[#f5f8ec] px-4 py-3 text-sm text-[#4f6225]"
        >
          {notice}
        </p>
      ) : null}

      {loadError ? (
        <div
          role="alert"
          className="mt-4 border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800"
        >
          <p>{loadError}</p>
          <button
            type="button"
            onClick={() => void loadUsers()}
            className="mt-2 font-semibold underline underline-offset-2 focus-visible:outline-2 focus-visible:outline-offset-2"
          >
            Try again
          </button>
        </div>
      ) : null}

      <div className="mt-4 overflow-x-auto border border-[#e0e4ea] bg-white">
        <table className="w-full min-w-[680px] text-left text-sm">
          <caption className="sr-only">
            Railway Express accounts and their roles
          </caption>
          <thead className="border-b border-[#e0e4ea] bg-[#f5f6f8]">
            <tr>
              <th scope="col" className="px-4 py-3 text-xs font-semibold tracking-[0.12em] text-[#657187] uppercase">
                User
              </th>
              <th scope="col" className="px-4 py-3 text-xs font-semibold tracking-[0.12em] text-[#657187] uppercase">
                Current role
              </th>
              <th scope="col" className="px-4 py-3 text-xs font-semibold tracking-[0.12em] text-[#657187] uppercase">
                Change role
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#e9ecf0]">
            {loading ? (
              <tr>
                <td
                  colSpan={3}
                  className="px-4 py-8 text-center text-[#667389]"
                  role="status"
                >
                  Loading accounts...
                </td>
              </tr>
            ) : loadError ? (
              <tr>
                <td colSpan={3} className="px-4 py-8 text-center text-[#667389]">
                  Accounts could not be loaded.
                </td>
              </tr>
            ) : users.length === 0 ? (
              <tr>
                <td colSpan={3} className="px-4 py-8 text-center text-[#667389]">
                  No accounts found.
                </td>
              </tr>
            ) : (
              users.map((user) => (
                <UserRoleRow
                  key={`${user.id}:${user.role}`}
                  user={user}
                  isCurrentUser={user.email === currentUserEmail}
                  onSaved={handleSaved}
                />
              ))
            )}
          </tbody>
        </table>
      </div>
      <div className="mt-6 flex items-start gap-3 border border-[#d4dfa4] bg-[#f7f9ed] p-4 text-sm text-[#435322]">
        <ShieldCheck
          aria-hidden="true"
          className="mt-0.5 size-4 shrink-0"
        />
        <div>
          <p className="font-semibold">Admin-only access</p>
          <p className="mt-1 text-[#59673a]">
            Only Admins can view accounts and save role changes. The API checks
            the signed-in role on the server.
          </p>
        </div>
      </div>
    </div>
  )
}

function UserRoleRow({
  user,
  isCurrentUser,
  onSaved,
}: {
  user: AdminUser
  isCurrentUser: boolean
  onSaved: (user: AdminUser) => void
}) {
  const [role, setRole] = useState<UserRole>(user.role)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState("")
  const changed = role !== user.role

  async function saveRole() {
    if (!changed || saving) {
      return
    }

    setSaving(true)
    setError("")

    try {
      const response = await fetch(
        `/api/v1/admin/users/${encodeURIComponent(user.id)}/role`,
        {
          method: "PATCH",
          headers: {
            "content-type": "application/json",
            accept: "application/json",
          },
          body: JSON.stringify({ role }),
        }
      )
      const body: unknown = await response.json().catch(() => null)

      if (!response.ok) {
        throw new Error(responseMessage(body, "Could not update this role."))
      }

      if (typeof body !== "object" || body === null) {
        throw new Error("The server returned an invalid user.")
      }

      const updated = parseAdminUser((body as Record<string, unknown>).data)
      onSaved(updated)
    } catch (saveError) {
      setError(
        saveError instanceof Error
          ? saveError.message
          : "Could not update this role."
      )
    } finally {
      setSaving(false)
    }
  }

  return (
    <tr className={isCurrentUser ? "bg-[#f8f9f2]" : undefined}>
      <td className="px-4 py-3">
        <div className="flex items-center gap-3">
          <UserAvatar user={user} />
          <div className="min-w-0">
            <p className="truncate font-medium text-[#24334b]">
              {user.name}
              {isCurrentUser ? (
                <span className="ml-2 border border-[#d2d8e1] bg-white px-1.5 py-0.5 text-xs text-[#667389]">
                  You
                </span>
              ) : null}
            </p>
            <p className="truncate text-xs text-[#667389]">{user.email}</p>
          </div>
        </div>
      </td>
      <td className="px-4 py-3">
        <span
          className={`inline-flex border px-2 py-1 text-xs font-medium ${ROLE_CLASSES[user.role]}`}
        >
          {ROLE_LABELS[user.role]}
        </span>
      </td>
      <td className="px-4 py-3">
        <div className="flex items-start gap-2">
          <div className="min-w-0 flex-1">
            <label htmlFor={`role-${user.id}`} className="sr-only">
              Role for {user.name}
            </label>
            <select
              id={`role-${user.id}`}
              value={role}
              onChange={(event) => {
                if (isUserRole(event.target.value)) {
                  setRole(event.target.value)
                }
              }}
              disabled={saving}
              className="h-10 w-full min-w-32 border border-[#cfd5df] bg-white px-3 text-sm text-[#24334b] outline-none focus:border-[#4b78aa] focus:ring-2 focus:ring-[#4b78aa]/15 disabled:opacity-60"
            >
              {USER_ROLES.map((option) => (
                <option key={option} value={option}>
                  {ROLE_LABELS[option]}
                </option>
              ))}
            </select>
            {error ? (
              <p className="mt-1 text-xs text-red-700" role="alert">
                {error}
              </p>
            ) : null}
          </div>
          <button
            type="button"
            onClick={saveRole}
            disabled={!changed || saving}
            aria-label={`Save role for ${user.name}`}
            className="h-10 shrink-0 bg-[#17243c] px-3 text-sm font-medium text-white outline-none hover:bg-[#263753] focus-visible:ring-2 focus-visible:ring-[#4b78aa] focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:bg-[#e9ecf0] disabled:text-[#7b8494]"
          >
            {saving ? "Saving..." : "Save"}
          </button>
        </div>
      </td>
    </tr>
  )
}
