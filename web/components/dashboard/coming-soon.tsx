import { Clock3 } from "lucide-react"

export default function ComingSoon({
  title,
  description,
}: {
  title: string
  description: string
}) {
  return (
    <div className="mx-auto max-w-3xl">
      <p className="text-sm font-medium text-[#08704b]">Admin workspace</p>
      <h1 className="mt-2 font-heading text-3xl font-semibold tracking-[-0.03em] text-[#18231e] sm:text-4xl">
        {title}
      </h1>
      <section className="mt-8 rounded-xl border border-[#dce5df] bg-white p-6 sm:p-8">
        <Clock3 aria-hidden="true" className="size-6 text-[#08704b]" />
        <h2 className="mt-4 font-heading text-xl font-semibold text-[#18231e]">
          This page is coming later
        </h2>
        <p className="mt-2 text-sm leading-6 text-[#66716a]">{description}</p>
      </section>
    </div>
  )
}
