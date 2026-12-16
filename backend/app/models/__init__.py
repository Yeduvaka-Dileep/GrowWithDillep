"""All tables. Importing this package registers every model with SQLAlchemy (and Alembic)."""

from .admin import AuditEntry, UserBatch
from .catalog import Category, Course, CourseModule, Lesson, MediaAsset, Price, Product, Section
from .commerce import (
    CartItem, Coupon, CouponRedemption, Entitlement, Order, Payment, ReferralClaim, SavedDownload,
    WishlistItem,
)
from .engagement import (
    Broadcast, Exam, ExamReminder, NotificationState, Prompt, PromptCategory, Review,
)
from .site import SITE_KEYS, LegalPage, SiteSetting
from .user import (
    ADMIN_ROLES, EMPTY_PROFILE, ROLE_PERMISSIONS, AuthSession, OAuthIdentity, OneTimeToken,
    RefreshToken, User, email_index, make_referral_code, normalize_email,
)

__all__ = [
    "ADMIN_ROLES", "EMPTY_PROFILE", "ROLE_PERMISSIONS", "SITE_KEYS", "AuditEntry", "AuthSession",
    "Broadcast", "CartItem", "Category", "Coupon", "CouponRedemption", "Course", "CourseModule",
    "Entitlement", "Exam", "ExamReminder", "LegalPage", "Lesson", "MediaAsset",
    "NotificationState", "OAuthIdentity", "OneTimeToken", "Order", "Payment", "Price", "Product",
    "Prompt", "PromptCategory", "ReferralClaim", "RefreshToken", "Review", "SavedDownload",
    "Section", "SiteSetting", "User", "UserBatch", "WishlistItem", "email_index",
    "make_referral_code",
    "normalize_email",
]
