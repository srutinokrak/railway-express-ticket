import SSLCommerzPayment from "sslcommerz-lts"

import type {
  CheckoutAdapter,
  CheckoutRequest,
} from "../booking/booking.model.ts"

interface SslCommerzClient {
  init(data: Record<string, string | number>): Promise<unknown>
}

interface SslCommerzInitResponse {
  status?: unknown
  GatewayPageURL?: unknown
}

function requiredEnv(name: string) {
  const value = process.env[name]?.trim()
  if (!value) {
    throw new Error(`Missing required SSLCommerz setting: ${name}`)
  }
  return value
}

function requiredCallbackUrl(name: string) {
  const value = requiredEnv(name)
  const url = new URL(value)
  const isLocalHttp =
    url.protocol === "http:" &&
    (url.hostname === "localhost" || url.hostname === "127.0.0.1")
  if (
    (url.protocol !== "https:" && !isLocalHttp) ||
    url.username ||
    url.password ||
    url.hash
  ) {
    throw new Error(`${name} must use HTTPS outside localhost.`)
  }
  return url.toString()
}

function isRecord(value: unknown): value is SslCommerzInitResponse {
  return typeof value === "object" && value !== null
}

function customerFields(request: CheckoutRequest) {
  const { customerDetails } = request
  return {
    cus_name: request.userName,
    cus_email: request.userEmail,
    cus_add1: customerDetails.addressLine1,
    cus_add2: customerDetails.addressLine2 ?? "",
    cus_city: customerDetails.city,
    cus_state: customerDetails.state ?? "",
    cus_postcode: customerDetails.postalCode,
    cus_country: customerDetails.country,
    cus_phone: customerDetails.phone,
    ship_name: request.userName,
    ship_add1: customerDetails.addressLine1,
    ship_add2: customerDetails.addressLine2 ?? "",
    ship_city: customerDetails.city,
    ship_state: customerDetails.state ?? "",
    ship_postcode: customerDetails.postalCode,
    ship_country: customerDetails.country,
  }
}

export const sslCommerzCheckoutAdapter: CheckoutAdapter = {
  async startHostedCheckout(request) {
    let response: unknown

    try {
      const storeId = requiredEnv("SSLCOMMERZ_STORE_ID")
      const storePassword = requiredEnv("SSLCOMMERZ_STORE_PASS")
      const isLiveValue = requiredEnv("SSLCOMMERZ_STORE_IS_LIVE").toLowerCase()
      if (isLiveValue !== "true" && isLiveValue !== "false") {
        throw new Error("SSLCOMMERZ_STORE_IS_LIVE must be true or false.")
      }

      const client: SslCommerzClient = new SSLCommerzPayment(
        storeId,
        storePassword,
        isLiveValue === "true"
      )

      response = await client.init({
        total_amount: request.amount.amountMinor / 100,
        currency: request.amount.currency,
        tran_id: request.providerTransactionId,
        success_url: requiredCallbackUrl("SSLCOMMERZ_SUCCESS_URL"),
        fail_url: requiredCallbackUrl("SSLCOMMERZ_FAIL_URL"),
        cancel_url: requiredCallbackUrl("SSLCOMMERZ_CANCEL_URL"),
        ipn_url: requiredCallbackUrl("SSLCOMMERZ_IPN_URL"),
        shipping_method: "NO",
        product_name: request.train.name,
        product_category: "Train ticket",
        product_profile: "general",
        ...customerFields(request),
      })
    } catch {
      throw new Error("SSLCommerz checkout initiation failed.")
    }

    if (
      !isRecord(response) ||
      response.status !== "SUCCESS" ||
      typeof response.GatewayPageURL !== "string"
    ) {
      throw new Error("SSLCommerz did not return a hosted-checkout URL.")
    }

    let redirectUrl: URL
    try {
      redirectUrl = new URL(response.GatewayPageURL)
    } catch {
      throw new Error("SSLCommerz returned an invalid hosted-checkout URL.")
    }
    if (
      redirectUrl.protocol !== "https:" ||
      !(
        redirectUrl.hostname === "sslcommerz.com" ||
        redirectUrl.hostname.endsWith(".sslcommerz.com")
      )
    ) {
      throw new Error("SSLCommerz returned an insecure hosted-checkout URL.")
    }

    return redirectUrl.toString()
  },
}
