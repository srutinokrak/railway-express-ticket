import Navbar from "@/components/navbar"
import PaymentReview from "@/components/payment-review"

export default async function PaymentPage({
  params,
}: {
  params: Promise<{ bookingId: string }>
}) {
  const { bookingId } = await params

  return (
    <div className="min-h-screen bg-[#f5f7f5]">
      <Navbar />
      <main className="px-5 py-10 sm:px-8 sm:py-14">
        <div className="mx-auto max-w-[1080px]">
          <PaymentReview bookingId={bookingId} />
        </div>
      </main>
    </div>
  )
}
