"""Catalogue lookups shared by checkout, library and admin."""

from dataclasses import dataclass

from app.extensions import db
from app.models import Course, Price, Product, Section


def resource_ref(resource_id: str) -> dict | None:
    """`ResourceRef` for a course or section id."""
    course = db.session.get(Course, resource_id)
    if course:
        return {"id": course.id, "type": "course", "title": course.title, "slug": course.slug,
                "path": course.path}
    section = db.session.get(Section, resource_id)
    if section:
        return {"id": section.id, "type": "section", "title": section.title,
                "slug": section.slug, "path": section.path}
    return None


def resource_index() -> dict[str, dict]:
    index = {
        c.id: {"id": c.id, "type": "course", "title": c.title, "slug": c.slug, "path": c.path}
        for c in Course.query.all()
    }
    for s in Section.query.all():
        index[s.id] = {"id": s.id, "type": "section", "title": s.title, "slug": s.slug,
                       "path": s.path}
    return index


@dataclass
class PriceDetails:
    product: Product
    price: Price
    resources: list[dict]


def price_details(price_id: str) -> PriceDetails | None:
    """A price on sale: active product with at least one existing, purchasable resource."""
    price = db.session.get(Price, price_id)
    if price is None:
        return None
    product = price.product
    if not product.is_active:
        return None
    resources = [r for r in (resource_ref(rid) for rid in product.resource_ids) if r]
    if not resources:
        return None
    for ref in resources:
        if ref["type"] == "course":
            course = db.session.get(Course, ref["id"])
            if course.status != "published" or course.visibility != "paid":
                return None
    return PriceDetails(product=product, price=price, resources=resources)
