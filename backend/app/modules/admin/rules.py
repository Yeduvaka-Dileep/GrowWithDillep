"""Admin permission rules (port of frontend `admin/rules.ts`). Each returns None or the reason."""

from datetime import datetime

from app.models import User

ASSIGNABLE_ROLES = ("co_admin", "editor", "support", "finance")
MAX_GRANT_DAYS = 3650
MAX_BULK_USERS = 500
ROLE_LABEL = {"owner": "Admin (owner)", "co_admin": "Co-admin", "editor": "Content editor",
              "support": "Support", "finance": "Finance"}


def check_role_change(actor: User, target: User, next_role: str | None) -> str | None:
    if not actor.can("admins.manage"):
        return "Only the admin (owner) can add or remove co-admins."
    if actor.id == target.id:
        return "You cannot change your own role."
    if target.admin_role == "owner" and actor.admin_role != "owner":
        return "Co-admins cannot change or remove the admin."
    if next_role == "owner":
        return "Ownership cannot be assigned from the admin panel."
    if next_role is not None and next_role not in ASSIGNABLE_ROLES:
        return "Choose a role."
    if target.admin_role == "owner":
        owners = User.query.filter_by(admin_role="owner", status="active").count()
        if owners <= 1:
            return "The last admin (owner) cannot be removed."
    if next_role and target.status == "blocked":
        return "This account is restricted. Unrestrict it before giving it a staff role."
    return None


def check_restriction(actor: User, target: User, restrict: bool, reason: str) -> str | None:
    if not actor.can("users.manage"):
        return "Only the admin (owner) can restrict user accounts."
    if actor.id == target.id:
        return "You cannot restrict your own account."
    if restrict and target.admin_role:
        return "Remove this person’s staff role before restricting the account."
    if restrict and len(reason.strip()) < 5:
        return "Give a short reason (at least 5 characters). It is kept in the activity log."
    return None


def check_grant(actor: User, target: User, validity_days: int | None,
                fixed_ends_at: datetime | None, now: datetime) -> str | None:
    if not actor.can("access.grant"):
        return "You do not have permission to give access."
    if target.status == "blocked":
        return "This account is restricted. Unrestrict it before giving access."
    if fixed_ends_at:
        return None if fixed_ends_at > now else "The end date must be in the future."
    if not validity_days or validity_days < 1:
        return "Enter the number of days (1 or more)."
    if validity_days > MAX_GRANT_DAYS:
        return f"Access can be given for at most {MAX_GRANT_DAYS} days."
    return None


def pluralize(count: int, singular: str, plural: str | None = None) -> str:
    return f"{count} {singular if count == 1 else (plural or singular + 's')}"
