"use client"

import Image from "next/image"
import Link from "next/link"
import { usePathname, useRouter } from "next/navigation"
import { useCallback, useEffect, useState } from "react"
import {
  LayoutDashboard,
  LogOut,
  Menu,
  Ticket,
  TrainFront,
  UserRound,
  Users,
  X,
  type LucideIcon,
} from "lucide-react"

import { getCurrentUser, signOutAuth, type AuthUser } from "@/lib/auth-request"
import { USER_ROLES, type UserRole } from "@/lib/roles"

type DashboardLink = {
  href: string
  label: string
  icon: LucideIcon
  roles: readonly UserRole[]
}

type DashboardSection = {
  title: string
  links: DashboardLink[]
}

const STAFF_ROLES: readonly UserRole[] = ["OPERATOR", "ADMIN"]

const NAVIGATION: DashboardSection[] = [
  {
    title: "Workspace",
    links: [
      {
        href: "/dashboard",
        label: "Overview",
        icon: LayoutDashboard,
        roles: USER_ROLES,
      },
    ],
  },
  {
    title: "Operations",
    links: [
      {
        href: "/dashboard/bookings",
        label: "Bookings",
        icon: Ticket,
        roles: USER_ROLES,
      },
      {
        href: "/dashboard/trains",
        label: "Trains",
        icon: TrainFront,
        roles: STAFF_ROLES,
      },
    ],
  },
  {
    title: "Administration",
    links: [
      {
        href: "/dashboard/users",
        label: "Users & roles",
        icon: Users,
        roles: ["ADMIN"],
      },
    ],
  },
]

function navigationForRole(role: UserRole) {
  return NAVIGATION.map((section) => ({
    ...section,
    links: section.links.filter((item) => item.roles.includes(role)),
  })).filter((section) => section.links.length > 0)
}

function AccountAvatar({ user }: { user: AuthUser }) {
  const [imageFailed, setImageFailed] = useState(false)
  const image = user.image?.trim()

  if (!image || imageFailed) {
    return (
      <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-white/10 text-white">
        <UserRound aria-hidden="true" className="size-5" />
      </span>
    )
  }

  return (
    <Image
      src={image}
      alt=""
      width={40}
      height={40}
      unoptimized
      onError={() => setImageFailed(true)}
      className="size-10 shrink-0 rounded-full object-cover"
    />
  )
}

export default function DashboardLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  const pathname = usePathname()
  const router = useRouter()
  const [menuOpen, setMenuOpen] = useState(false)
  const [user, setUser] = useState<AuthUser | null>(null)
  const [loading, setLoading] = useState(true)
  const [sessionError, setSessionError] = useState("")
  const [signOutError, setSignOutError] = useState("")
  const [signingOut, setSigningOut] = useState(false)
  const navigation = user ? navigationForRole(user.role) : []

  const loadSession = useCallback(async () => {
    setLoading(true)
    setSessionError("")

    try {
      setUser(await getCurrentUser())
    } catch (error) {
      setSessionError(
        error instanceof Error
          ? error.message
          : "Could not check your account session."
      )
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    void Promise.resolve().then(loadSession)
  }, [loadSession])

  async function handleSignOut() {
    setSignOutError("")
    setSigningOut(true)
    const result = await signOutAuth()

    if (!result.ok) {
      setSignOutError(result.message)
      setSigningOut(false)
      return
    }

    setUser(null)
    setSigningOut(false)
    setMenuOpen(false)
    router.replace("/")
    router.refresh()
  }

  return (
    <div className="min-h-screen bg-[#f5f6f8] text-[#192638]">
      {menuOpen ? (
        <button
          type="button"
          aria-label="Close dashboard menu"
          onClick={() => setMenuOpen(false)}
          className="fixed inset-0 z-40 bg-[#101c32]/70 lg:hidden"
        />
      ) : null}

      <aside
        id="dashboard-sidebar"
        aria-label="Dashboard navigation"
        className={`fixed inset-y-0 left-0 z-50 flex w-64 flex-col bg-[#101c32] text-white transition-transform duration-200 ${
          menuOpen
            ? "visible translate-x-0"
            : "-translate-x-full invisible lg:visible lg:translate-x-0"
        }`}
      >
        <div className="flex h-[68px] items-center justify-between border-b border-white/10 px-5">
          <Link
            href="/"
            onClick={() => setMenuOpen(false)}
            className="flex items-center gap-3 rounded-sm outline-none focus-visible:ring-2 focus-visible:ring-[#dce889]"
          >
            <span className="flex size-9 items-center justify-center rounded-sm bg-white text-[#101c32]">
              <TrainFront aria-hidden="true" className="size-5" />
            </span>
            <span className="font-heading text-base font-semibold">
              RailBondhu
            </span>
          </Link>
          <button
            type="button"
            aria-label="Close dashboard menu"
            onClick={() => setMenuOpen(false)}
            className="flex size-9 items-center justify-center rounded-sm text-white/75 outline-none hover:bg-white/10 focus-visible:ring-2 focus-visible:ring-[#dce889] lg:hidden"
          >
            <X aria-hidden="true" className="size-5" />
          </button>
        </div>

        <nav aria-label="Dashboard pages" className="flex-1 overflow-y-auto px-3 py-6">
          {loading ? (
            <p className="px-3 text-sm text-white/60" role="status">
              Loading your pages...
            </p>
          ) : navigation.map((section) => (
            <div key={section.title} className="mb-6 last:mb-0">
              <p className="px-3 text-xs font-medium tracking-[0.12em] text-white/55 uppercase">
                {section.title}
              </p>
              <ul className="mt-2 space-y-1">
                {section.links.map((item) => {
                  const Icon = item.icon
                  const active =
                    pathname === item.href ||
                    (item.href !== "/dashboard" &&
                      pathname.startsWith(`${item.href}/`))

                  return (
                    <li key={item.href}>
                      <Link
                        href={item.href}
                        aria-current={active ? "page" : undefined}
                        onClick={() => setMenuOpen(false)}
                        className={`relative flex items-center gap-3 rounded-sm px-3 py-2.5 text-sm outline-none focus-visible:ring-2 focus-visible:ring-[#dce889] ${
                          active
                            ? "bg-white/10 font-medium text-white before:absolute before:inset-y-2 before:left-0 before:w-1 before:bg-[#dce889]"
                            : "text-white/70 hover:bg-white/5 hover:text-white"
                        }`}
                      >
                        <Icon aria-hidden="true" className="size-4" />
                        {item.href === "/dashboard/bookings" &&
                        user?.role === "PASSENGER"
                          ? "My bookings"
                          : item.label}
                      </Link>
                    </li>
                  )
                })}
              </ul>
            </div>
          ))}
          <Link
            href="/"
            onClick={() => setMenuOpen(false)}
            className="mt-1 flex items-center gap-3 rounded-sm px-3 py-2.5 text-sm text-white/70 outline-none hover:bg-white/5 hover:text-white focus-visible:ring-2 focus-visible:ring-[#dce889]"
          >
            <TrainFront aria-hidden="true" className="size-4" />
            Back to RailBondhu
          </Link>
        </nav>

        <div className="border-t border-white/10 p-4">
          {loading ? (
            <p className="text-sm text-white/70" role="status">
              Checking account...
            </p>
          ) : user ? (
            <>
              <div className="flex items-center gap-3">
                <AccountAvatar user={user} />
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium">{user.name}</p>
                  <p className="truncate text-xs text-white/60">{user.email}</p>
                </div>
              </div>
              <button
                type="button"
                onClick={handleSignOut}
                disabled={signingOut}
                className="mt-4 flex w-full items-center justify-center gap-2 rounded-sm border border-white/20 px-3 py-2 text-sm text-white/80 outline-none hover:bg-white/10 hover:text-white focus-visible:ring-2 focus-visible:ring-[#dce889] disabled:cursor-wait disabled:opacity-60"
              >
                <LogOut aria-hidden="true" className="size-4" />
                {signingOut ? "Signing out..." : "Sign out"}
              </button>
            </>
          ) : (
            <div className="flex items-center gap-3">
              <span className="flex size-10 items-center justify-center rounded-full bg-white/10 text-white">
                <UserRound aria-hidden="true" className="size-5" />
              </span>
              <div>
                <p className="text-sm font-medium">Guest preview</p>
                <Link
                  href="/signin"
                  onClick={() => setMenuOpen(false)}
                  className="text-xs text-[#dce889] underline underline-offset-2"
                >
                  Sign in
                </Link>
              </div>
            </div>
          )}
          {signOutError ? (
            <p role="alert" className="mt-3 text-xs text-red-200">
              {signOutError}
            </p>
          ) : null}
        </div>
      </aside>

      <div className="min-h-screen lg:pl-64">
        <header className="sticky top-0 z-30 flex h-[68px] items-center justify-between border-b border-[#e0e4ea] bg-white px-5 sm:px-8">
          <div className="flex items-center gap-3">
            <button
              type="button"
              aria-label="Open dashboard menu"
              aria-expanded={menuOpen}
              aria-controls="dashboard-sidebar"
              onClick={() => setMenuOpen(true)}
              className="flex size-10 items-center justify-center rounded-sm text-[#192638] outline-none hover:bg-[#f1f3f6] focus-visible:ring-2 focus-visible:ring-[#4b78aa] lg:hidden"
            >
              <Menu aria-hidden="true" className="size-5" />
            </button>
            <span className="text-sm font-medium text-[#43516a]">
              Dashboard
            </span>
          </div>
          <Link
            href="/"
            className="text-sm font-medium text-[#315d91] outline-none hover:text-[#193d69] focus-visible:ring-2 focus-visible:ring-[#4b78aa]"
          >
            Visit website
          </Link>
        </header>

        {sessionError ? (
          <div className="flex flex-wrap items-center gap-3 border-b border-red-200 bg-red-50 px-5 py-3 text-sm text-red-800 sm:px-8">
            <p role="alert">{sessionError}</p>
            <button
              type="button"
              onClick={() => void loadSession()}
              className="font-semibold underline underline-offset-2"
            >
              Retry
            </button>
          </div>
        ) : null}

        <main className="mx-auto w-full max-w-6xl px-5 py-8 sm:px-8 md:py-10">
          {children}
        </main>
      </div>
    </div>
  )
}
