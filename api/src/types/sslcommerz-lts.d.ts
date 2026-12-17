declare module "sslcommerz-lts" {
  interface InitResponse {
    status?: string
    GatewayPageURL?: string
  }

  export default class SSLCommerzPayment {
    constructor(
      storeId: string | undefined,
      storePassword: string | undefined,
      isLive?: boolean
    )

    init(data: Record<string, string | number>): Promise<InitResponse>
  }
}
