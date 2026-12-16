"""`/api/v1/me/library`: the learner's access records. See docs/api/library.md."""

from flask import Blueprint, jsonify

from app.core.auth import current_user
from app.models import Entitlement
from app.serializers import entitlement
from app.services.catalog import resource_index

bp = Blueprint("library", __name__, url_prefix="/api/v1/me")


@bp.get("/library")
def my_library():
    user = current_user()
    index = resource_index()
    rows = Entitlement.query.filter_by(user_id=user.id).order_by(Entitlement.expires_at).all()
    return jsonify([entitlement(e, index) for e in rows])
