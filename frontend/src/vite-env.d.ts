/// <reference types="vite/client" />

// Typed environment variables. Only variables starting with VITE_ reach the browser,
// so never put secrets here.
interface ImportMetaEnv {
  /** Base path or URL of the backend API, e.g. "/api/v1" (dev proxy) or "https://api.example.com/api/v1". */
  readonly VITE_API_BASE_URL: string
  /** Public site URL, used for canonical links and sharing. */
  readonly VITE_SITE_URL: string
  /** Razorpay public Key ID (rzp_test_… locally). The secret stays on the backend. */
  readonly VITE_RAZORPAY_KEY_ID: string
  /** Dev only: where the Vite proxy forwards /api (default http://localhost:8000). */
  readonly VITE_DEV_API_PROXY_TARGET?: string
}

interface ImportMeta {
  readonly env: ImportMetaEnv
}
