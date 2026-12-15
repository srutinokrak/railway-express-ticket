"use client"

import Link from "next/link"
import { useRouter } from "next/navigation"
import { Eye, EyeOff, LockKeyhole, Mail } from "lucide-react"
import { useState } from "react"

import Navbar from "@/components/navbar"
import { submitAuth } from "@/lib/auth-request"
import { useReturnTo, withReturnTo } from "@/lib/return-to"

const fieldClass =
  "h-12 w-full rounded-md border border-[#d6ddd9] bg-white px-3 text-sm text-[#18231e] outline-none transition focus:border-[#08704b] focus:ring-2 focus:ring-[#08704b]/15"

export default function SigninPage() {
  const router = useRouter()
  const [passwordVisible, setPasswordVisible] = useState(false)
  const [error, setError] = useState("")
  const [pending, setPending] = useState(false)
  const returnTo = useReturnTo()

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError("")
    setPending(true)

    const formData = new FormData(event.currentTarget)
    const result = await submitAuth("sign-in/email", {
      email: String(formData.get("email") ?? "")
        .trim()
        .toLowerCase(),
      password: String(formData.get("password") ?? ""),
    })

    if (!result.ok) {
      setError(result.message)
      setPending(false)
      return
    }

    router.replace(returnTo)
    router.refresh()
  }

  return (
    <div className="min-h-screen bg-[#f2f6f3]">
      <Navbar />

      <main className="mx-auto max-w-[1320px] px-4 py-5 sm:px-8 sm:py-8 lg:px-12 lg:py-10">
        <section className="grid overflow-hidden rounded-xl bg-white shadow-[0_16px_55px_rgba(16,37,29,0.10)] lg:min-h-[620px] lg:grid-cols-[0.95fr_1.05fr]">
          <aside
            className="relative flex min-h-[230px] items-end overflow-hidden bg-[#10251d] bg-cover bg-center sm:min-h-[270px] lg:min-h-full"
            style={{
              backgroundImage:
                "linear-gradient(180deg, rgba(7, 24, 17, 0.1) 0%, rgba(7, 24, 17, 0.82) 100%), url('/railbondhu-train-interior.jpg')",
            }}
          >
            <div className="relative max-w-[540px] p-6 text-white sm:p-9 lg:p-12">
              <p className="mb-3 text-xs font-medium text-white/75">
                Welcome back
              </p>
              <h2 className="max-w-[460px] font-heading text-3xl leading-tight font-semibold tracking-[-0.03em] sm:text-4xl">
                Your next journey is closer than you think.
              </h2>
              <p className="mt-3 max-w-[380px] text-sm leading-6 text-white/80">
                Sign in to continue to your RailBondhu account.
              </p>
            </div>
          </aside>

          <div className="flex items-center justify-center px-5 py-9 sm:px-10 sm:py-12 lg:px-14">
            <div className="w-full max-w-[430px]">
              <div className="mb-8">
                <h1 className="font-heading text-3xl font-semibold tracking-[-0.03em] text-[#18231e] sm:text-4xl">
                  Sign in
                </h1>
                <p className="mt-3 text-sm leading-6 text-[#66716a]">
                  Use the email and password for your account.
                </p>
              </div>

              <form
                noValidate
                onSubmit={handleSubmit}
                aria-busy={pending}
                className="space-y-5"
              >
                {error ? (
                  <p
                    role="alert"
                    className="rounded-md border border-red-200 bg-red-50 px-3 py-2.5 text-sm text-red-800"
                  >
                    {error}
                  </p>
                ) : null}

                <div>
                  <label
                    htmlFor="email"
                    className="mb-2 block text-sm font-medium text-[#27342d]"
                  >
                    Email
                  </label>
                  <div className="relative">
                    <Mail
                      aria-hidden="true"
                      className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-[#7b857f]"
                    />
                    <input
                      id="email"
                      name="email"
                      type="email"
                      autoComplete="email"
                      placeholder="you@example.com"
                      required
                      className={`${fieldClass} pl-10`}
                    />
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="password"
                    className="mb-2 block text-sm font-medium text-[#27342d]"
                  >
                    Password
                  </label>
                  <div className="relative">
                    <LockKeyhole
                      aria-hidden="true"
                      className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-[#7b857f]"
                    />
                    <input
                      id="password"
                      name="password"
                      type={passwordVisible ? "text" : "password"}
                      autoComplete="current-password"
                      placeholder="Your password"
                      maxLength={128}
                      required
                      className={`${fieldClass} px-10`}
                    />
                    <button
                      type="button"
                      aria-label={
                        passwordVisible ? "Hide password" : "Show password"
                      }
                      onClick={() => setPasswordVisible((visible) => !visible)}
                      className="absolute top-1/2 right-3 flex size-7 -translate-y-1/2 items-center justify-center rounded text-[#66716a] outline-none hover:text-[#08704b] focus-visible:ring-2 focus-visible:ring-[#08704b]"
                    >
                      {passwordVisible ? (
                        <EyeOff aria-hidden="true" className="size-4" />
                      ) : (
                        <Eye aria-hidden="true" className="size-4" />
                      )}
                    </button>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={pending}
                  className="flex h-12 w-full items-center justify-center rounded-md bg-[#08704b] px-5 text-sm font-semibold text-white outline-none transition-colors hover:bg-[#075c3f] focus-visible:ring-2 focus-visible:ring-[#08704b] focus-visible:ring-offset-2"
                >
                  {pending ? "Signing in..." : "Sign in"}
                </button>
              </form>

              <p className="mt-6 text-center text-sm text-[#66716a]">
                New to RailBondhu?{" "}
                <Link
                  href={withReturnTo("/signup", returnTo)}
                  className="font-semibold text-[#08704b] underline-offset-4 hover:underline"
                >
                  Create an account
                </Link>
              </p>
            </div>
          </div>
        </section>
      </main>
    </div>
  )
}
