import { useSyncExternalStore } from "react"

const RETURN_TO_ORIGIN = "https://railbondhu.invalid"

function subscribeToLocation() {
  return () => {}
}

export function getSafeReturnTo(value: string | null) {
  if (
    !value ||
    !value.startsWith("/") ||
    value.startsWith("//") ||
    value.includes("\\") ||
    /[\u0000-\u001f]/.test(value)
  ) {
    return "/"
  }

  try {
    const target = new URL(value, RETURN_TO_ORIGIN)
    if (target.origin !== RETURN_TO_ORIGIN) {
      return "/"
    }
    return `${target.pathname}${target.search}${target.hash}`
  } catch {
    return "/"
  }
}

export function useReturnTo() {
  return useSyncExternalStore(
    subscribeToLocation,
    () =>
      getSafeReturnTo(
        new URLSearchParams(window.location.search).get("returnTo")
      ),
    () => "/"
  )
}

export function withReturnTo(path: string, returnTo: string) {
  if (returnTo === "/") {
    return path
  }

  const query = new URLSearchParams({ returnTo })
  return `${path}?${query.toString()}`
}
