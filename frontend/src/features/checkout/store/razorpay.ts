/**
 * Opens Razorpay Checkout (https://razorpay.com/docs/payments/payment-gateway/web-integration/standard/)
 * for an order the server created. The script is loaded once, on the first payment. Resolves with
 * what the server needs to verify the payment, or `null` if the buyer closed the window.
 */
const SCRIPT_URL = 'https://checkout.razorpay.com/v1/checkout.js'

type RazorpayResponse = { razorpay_payment_id: string; razorpay_signature: string }

type RazorpayOptions = {
  key: string
  amount: number
  currency: string
  order_id: string
  name: string
  description: string
  prefill: { name: string; email: string; contact?: string }
  theme?: { color?: string }
  handler: (response: RazorpayResponse) => void
  modal: { ondismiss: () => void }
}

type RazorpayConstructor = new (options: RazorpayOptions) => { open: () => void }

declare global {
  interface Window {
    Razorpay?: RazorpayConstructor
  }
}

let loading: Promise<RazorpayConstructor> | null = null

function loadScript(): Promise<RazorpayConstructor> {
  if (window.Razorpay) return Promise.resolve(window.Razorpay)
  loading ??= new Promise((resolve, reject) => {
    const script = document.createElement('script')
    script.src = SCRIPT_URL
    script.async = true
    script.onload = () =>
      window.Razorpay ? resolve(window.Razorpay) : reject(new Error('Payment window failed.'))
    script.onerror = () => {
      loading = null
      reject(new Error('Could not open the payment window. Check your connection.'))
    }
    document.head.append(script)
  })
  return loading
}

export type GatewayOrder = {
  keyId: string
  amountPaise: number
  currency: string
  gatewayOrderId: string
}

export type Buyer = { name: string; email: string; phone: string | null }

export async function openRazorpay(
  order: GatewayOrder,
  buyer: Buyer,
  details: { siteName: string; description: string },
): Promise<{ gatewayPaymentId: string; signature: string } | null> {
  const Razorpay = await loadScript()
  return new Promise((resolve) => {
    const checkout = new Razorpay({
      key: order.keyId,
      amount: order.amountPaise,
      currency: order.currency,
      order_id: order.gatewayOrderId,
      name: details.siteName,
      description: details.description,
      prefill: { name: buyer.name, email: buyer.email, contact: buyer.phone ?? undefined },
      handler: (response) =>
        resolve({
          gatewayPaymentId: response.razorpay_payment_id,
          signature: response.razorpay_signature,
        }),
      // A declined card is shown inside Razorpay's window, where the buyer can try again; only
      // closing the window ends the attempt (a later success must still reach `handler`).
      modal: { ondismiss: () => resolve(null) },
    })
    checkout.open()
  })
}
