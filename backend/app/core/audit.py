"""The activity log: every admin change records who, what and when."""

from app.extensions import db
from app.models import AuditEntry, User

from .ids import new_id


def record(actor: User, action: str, summary: str, target_ids: list[str] | None = None) -> AuditEntry:
    entry = AuditEntry(
        id=new_id("aud"), actor_id=actor.id, actor_name=actor.name, actor_role=actor.admin_role,
        action=action, summary=summary, target_ids=list(target_ids or []),
    )
    db.session.add(entry)
    return entry
