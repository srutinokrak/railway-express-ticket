const COLUMNS = [
  { title: "Explore", links: ["Routes", "Timetable", "Fares", "Stations"] },
  { title: "Support", links: ["Help centre", "Contact us", "Accessibility"] },
  { title: "Legal", links: ["Terms of service", "Privacy policy"] },
]

export default function SiteFooter() {
  return (
    <footer className="bg-[#142B3B] text-[#FAF9F6]">
      <div className="mx-auto max-w-6xl px-6 py-14 md:py-16">
        <div className="grid gap-10 md:grid-cols-[1.6fr_1fr_1fr_1fr]">
          <div className="max-w-[34ch]">
            <div className="flex items-center gap-2.5">
              <svg viewBox="0 0 24 24" aria-hidden="true" className="size-5">
                <path
                  d="M3 12h18"
                  stroke="#FAF9F6"
                  strokeOpacity="0.4"
                  strokeWidth="2"
                  strokeLinecap="round"
                />
                <circle cx="6" cy="12" r="3.5" fill="#FAF9F6" />
                <circle cx="18" cy="12" r="3" fill="#167D5A" />
                <circle
                  cx="18"
                  cy="12"
                  r="4.4"
                  fill="none"
                  stroke="#FAF9F6"
                  strokeOpacity="0.75"
                  strokeWidth="1.2"
                />
              </svg>
              <span className="font-heading text-base font-bold">
                Railway Express
              </span>
            </div>
            <p className="mt-3 text-sm leading-relaxed text-[#FAF9F6]/65">
              Intercity train tickets across Bangladesh — search, compare, and
              book with confidence.
            </p>
          </div>

          {COLUMNS.map((column) => (
            <nav key={column.title} aria-label={column.title}>
              <h2 className="text-[0.8125rem] font-semibold">{column.title}</h2>
              <ul className="mt-4 space-y-2.5">
                {column.links.map((link) => (
                  <li key={link}>
                    <a
                      href="#"
                      className="rounded-sm text-sm text-[#FAF9F6]/70 underline-offset-4 transition-colors outline-none hover:text-[#FAF9F6] hover:underline focus-visible:ring-2 focus-visible:ring-[#E9A23B]"
                    >
                      {link}
                    </a>
                  </li>
                ))}
              </ul>
            </nav>
          ))}
        </div>

        <div className="mt-12 border-t border-[#FAF9F6]/10 pt-6 text-[0.8125rem] text-[#FAF9F6]/60">
          © 2026 Railway Express
        </div>
      </div>
    </footer>
  )
}
