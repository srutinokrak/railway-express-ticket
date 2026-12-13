"use client"

import Link from "next/link"
import Image from "next/image"
import { useRouter } from "next/navigation"
import { Menu, UserRound, X } from "lucide-react"
import { useCallback, useEffect, useState } from "react"

import { getCurrentUser, signOutAuth, type AuthUser } from "@/lib/auth-request"

const LINKS = [
  { label: "Search trains", href: "/#search" },
  { label: "Popular routes", href: "/#popular-routes" },
  { label: "How it works", href: "/#how-it-works" },
  { label: "Help", href: "/#help" },
]

function Brand() {
  return (
    <Link
      href="/"
      aria-label="RailBondhu home"
      className="flex shrink-0 items-center gap-2 rounded-sm text-[#18231e] outline-none focus-visible:ring-2 focus-visible:ring-[#08704b] focus-visible:ring-offset-2"
    >
      <svg
        aria-hidden="true"
        viewBox="0 0 24 24"
        className="size-7 rounded-[7px] bg-[#08704b] p-1.5"
      >
        <path
          d="M5 15.5V8.8A2.8 2.8 0 0 1 7.8 6h8.4A2.8 2.8 0 0 1 19 8.8v6.7M5 12h14M8 17.5l-1.5 2m9.5-2 1.5 2M8 9.2h3m5 0h-3M8 15.5h.01m8-.01h.01"
          fill="none"
          stroke="white"
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth="1.5"
        />
      </svg>
      <span className="text-sm font-semibold tracking-[-0.02em]">
        RailBondhu
      </span>
    </Link>
  )
}

function UserAvatar({ user }: { user: AuthUser }) {
  const [imageFailed, setImageFailed] = useState(false)
  const image = user.image?.trim()

  return (
    <span className="flex size-9 shrink-0 items-center justify-center overflow-hidden rounded-full bg-[#e8f1ec] text-[#08704b]">
      {image && !imageFailed ? (
        <Image
          src={image}
          alt=""
          width={36}
          height={36}
          unoptimized
          onError={() => setImageFailed(true)}
          className="size-full object-cover"
        />
      ) : (
        <UserRound aria-hidden="true" className="size-5" />
      )}
    </span>
  )
}

function SignedInControls({
  user,
  pending,
  onSignOut,
  onNavigate,
  className,
}: {
  user: AuthUser
  pending: boolean
  onSignOut: () => void
  onNavigate?: () => void
  className: string
}) {
  return (
    <div className={className}>
      <div className="flex min-w-0 items-center gap-2">
        <UserAvatar user={user} />
        <span className="max-w-36 truncate text-[13px] font-medium text-[#18231e]">
          {user.name}
        </span>
      </div>
      <Link
        href="/dashboard"
        onClick={onNavigate}
        className="rounded-sm px-1 py-2 text-[13px] font-medium text-[#08704b] outline-none hover:text-[#075c3f] focus-visible:ring-2 focus-visible:ring-[#08704b]"
      >
        Dashboard
      </Link>
      <button
        type="button"
        onClick={onSignOut}
        disabled={pending}
        className="rounded-sm px-1 py-2 text-[13px] font-medium text-[#18231e] outline-none hover:text-[#08704b] focus-visible:ring-2 focus-visible:ring-[#08704b] disabled:cursor-wait disabled:opacity-60"
      >
        {pending ? "Signing out..." : "Sign out"}
      </button>
    </div>
  )
}

export default function Navbar() {
  const router = useRouter()
  const [menuOpen, setMenuOpen] = useState(false)
  const [user, setUser] = useState<AuthUser | null>(null)
  const [authStatus, setAuthStatus] = useState<
    "loading" | "signed-in" | "signed-out" | "error"
  >("loading")
  const [sessionError, setSessionError] = useState("")
  const [signOutError, setSignOutError] = useState("")
  const [signingOut, setSigningOut] = useState(false)

  const loadSession = useCallback(async () => {
    try {
      const currentUser = await getCurrentUser()
      setUser(currentUser)
      setAuthStatus(currentUser ? "signed-in" : "signed-out")
      setSessionError("")
    } catch (error) {
      setUser(null)
      setAuthStatus("error")
      setSessionError(
        error instanceof Error
          ? error.message
          : "Could not check your account session."
      )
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
    setAuthStatus("signed-out")
    setSigningOut(false)
    setMenuOpen(false)
    router.refresh()
  }

  return (
    <header className="relative z-20 bg-white">
      <div className="mx-auto flex h-[68px] max-w-[1320px] items-center justify-between px-5 sm:px-8 lg:px-12">
        <Brand />

        <nav
          aria-label="Main navigation"
          className="hidden items-center gap-8 md:flex"
        >
          {LINKS.map((link) => (
            <Link
              key={link.label}
              href={link.href}
              className="rounded-sm text-[13px] text-[#535c57] outline-none transition-colors hover:text-[#08704b] focus-visible:ring-2 focus-visible:ring-[#08704b] focus-visible:ring-offset-4"
            >
              {link.label}
            </Link>
          ))}
        </nav>

        <div className="hidden items-center gap-5 md:flex">
          {authStatus === "signed-in" && user ? (
            <SignedInControls
              user={user}
              pending={signingOut}
              onSignOut={handleSignOut}
              className="flex items-center gap-4"
            />
          ) : authStatus === "signed-out" || authStatus === "error" ? (
            <>
              <Link
                href="/signin"
                className="rounded-sm px-1 py-2 text-[13px] font-medium text-[#18231e] outline-none hover:text-[#08704b] focus-visible:ring-2 focus-visible:ring-[#08704b]"
              >
                Log in
              </Link>
              <Link
                href="/signup"
                className="rounded-md border border-[#d6ddd9] px-4 py-2 text-[13px] font-medium text-[#18231e] outline-none transition-colors hover:border-[#08704b] hover:text-[#08704b] focus-visible:ring-2 focus-visible:ring-[#08704b] focus-visible:ring-offset-2"
              >
                Sign up
              </Link>
            </>
          ) : authStatus === "loading" ? (
            <span className="sr-only" role="status">
              Checking account
            </span>
          ) : null}
        </div>

        <button
          type="button"
          aria-label={menuOpen ? "Close navigation menu" : "Open navigation menu"}
          aria-expanded={menuOpen}
          aria-controls="mobile-navigation"
          onClick={() => setMenuOpen((open) => !open)}
          className="flex size-10 items-center justify-center rounded-md text-[#18231e] outline-none hover:bg-[#f2f6f3] focus-visible:ring-2 focus-visible:ring-[#08704b] md:hidden"
        >
          {menuOpen ? (
            <X aria-hidden="true" className="size-5" />
          ) : (
            <Menu aria-hidden="true" className="size-5" />
          )}
        </button>
      </div>

      {menuOpen && (
        <nav
          id="mobile-navigation"
          aria-label="Mobile navigation"
          className="absolute inset-x-0 top-full border-t border-[#edf0ee] bg-white px-5 py-4 shadow-lg md:hidden"
        >
          <div className="mx-auto flex max-w-[1320px] flex-col">
            {LINKS.map((link) => (
              <Link
                key={link.label}
                href={link.href}
                onClick={() => setMenuOpen(false)}
                className="rounded-sm py-3 text-sm text-[#35413a] outline-none hover:text-[#08704b] focus-visible:ring-2 focus-visible:ring-[#08704b]"
              >
                {link.label}
              </Link>
            ))}
            <div className="mt-2 flex items-center gap-5 border-t border-[#edf0ee] pt-3">
              {authStatus === "signed-in" && user ? (
                <SignedInControls
                  user={user}
                  pending={signingOut}
                  onSignOut={handleSignOut}
                  onNavigate={() => setMenuOpen(false)}
                  className="flex flex-wrap items-center gap-4"
                />
              ) : authStatus === "signed-out" || authStatus === "error" ? (
                <>
                  <Link
                    href="/signin"
                    onClick={() => setMenuOpen(false)}
                    className="py-2 text-sm font-medium text-[#18231e]"
                  >
                    Log in
                  </Link>
                  <Link
                    href="/signup"
                    onClick={() => setMenuOpen(false)}
                    className="rounded-md border border-[#d6ddd9] px-4 py-2 text-sm font-medium text-[#18231e]"
                  >
                    Sign up
                  </Link>
                </>
              ) : (
                <span className="py-2 text-sm text-[#66716a]">
                  Checking account...
                </span>
              )}
            </div>
            {signOutError ? (
              <p role="alert" className="mt-2 text-sm text-red-700">
                {signOutError}
              </p>
            ) : null}
          </div>
        </nav>
      )}
      {sessionError ? (
        <div className="mx-auto flex max-w-[1320px] items-center gap-3 px-5 pb-3 text-xs text-red-700 sm:px-8 lg:px-12">
          <p role="alert">{sessionError}</p>
          <button
            type="button"
            onClick={() => {
              setAuthStatus("loading")
              void loadSession()
            }}
            className="shrink-0 font-semibold underline underline-offset-2"
          >
            Retry
          </button>
        </div>
      ) : null}
      {signOutError && !menuOpen ? (
        <p
          role="alert"
          className="mx-auto max-w-[1320px] px-5 pb-3 text-xs text-red-700 sm:px-8 lg:px-12"
        >
          {signOutError}
        </p>
      ) : null}
    </header>
  )
}
