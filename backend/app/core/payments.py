"""Payment gateways behind one interface.

* `mock` (local and tests): no money moves; the result is decided by the verify call
  (`simulateFailure`).
* `razorpay`: creates a Razorpay order, verifies the checkout signature (HMAC-SHA256 with the key
  secret) and the webhook signature (with the webhook secret), and sends refunds to Razorpay.
* `free` is not a gateway: a payment of ₹0 (a 100 % offer) needs no gateway at all.
"""

import hashlib
import hmac
import secrets

import requests
from flask import current_app

from app.core.errors import ApiError

API = "https://api.razorpay.com/v1"
UNAVAILABLE = "Online payments are not available right now. Please try again in a few minutes."
MIN_RAZORPAY_PAISE = 100  # Razorpay's smallest order is ₹1.


def provider() -> str:
    return current_app.config["PAYMENT_PROVIDER"]


def _keys() -> tuple[str, str]:
    config = current_app.config
    key_id, secret = config["RAZORPAY_KEY_ID"], config["RAZORPAY_KEY_SECRET"]
    if not key_id or not secret:
        current_app.logger.error("PAYMENT_PROVIDER=razorpay but the Razorpay keys are not set")
        raise ApiError(UNAVAILABLE, status=503, code="payments_unavailable")
    return key_id, secret


def _call(method: str, path: str, payload: dict) -> dict:
    try:
        response = requests.request(method, f"{API}{path}", auth=_keys(), json=payload, timeout=15)
    except requests.RequestException:
        current_app.logger.exception("Razorpay %s %s failed", method, path)
        raise ApiError(UNAVAILABLE, status=503, code="payments_unavailable") from None
    if response.status_code >= 400:
        try:
            detail = response.json().get("error", {}).get("description", "")
        except ValueError:
            detail = ""
        current_app.logger.error("Razorpay %s %s → %s %s", method, path,
                                 response.status_code, detail)
        raise ApiError(detail or UNAVAILABLE, status=502, code="gateway_error")
    return response.json()


def create_gateway_order(payment_id: str, amount_paise: int) -> str:
    if provider() != "razorpay":
        return f"order_MOCK{secrets.token_hex(6)}"
    order = _call("POST", "/orders", {
        "amount": amount_paise, "currency": "INR", "receipt": payment_id, "payment_capture": 1,
        "notes": {"paymentId": payment_id},
    })
    return order["id"]


def refund(payment_ref: str, amount_paise: int, note: str) -> str | None:
    """Refunds part or all of a captured Razorpay payment (a cart payment is refunded one order
    at a time). Returns Razorpay's refund id; `None` for payments that did not use Razorpay."""
    if not payment_ref or not payment_ref.startswith("pay_") or "MOCK" in payment_ref:
        return None
    result = _call("POST", f"/payments/{payment_ref}/refund",
                   {"amount": amount_paise, "notes": {"reason": note[:250]}})
    return result.get("id")


def verify_checkout_signature(order_id: str, payment_id: str, signature: str) -> bool:
    _key_id, secret = _keys()
    expected = hmac.new(secret.encode(), f"{order_id}|{payment_id}".encode(),
                        hashlib.sha256).hexdigest()
    return hmac.compare_digest(expected, signature or "")


def verify_webhook_signature(raw_body: bytes, signature: str) -> bool:
    secret = current_app.config["RAZORPAY_WEBHOOK_SECRET"]
    if not secret:  # never accept unsigned webhooks
        return False
    expected = hmac.new(secret.encode(), raw_body, hashlib.sha256).hexdigest()
    return hmac.compare_digest(expected, signature or "")


def mock_payment_ref() -> str:
    return f"pay_MOCK{secrets.token_hex(6)}"
