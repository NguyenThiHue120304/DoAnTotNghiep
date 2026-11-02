import datetime
import numpy as np
from sqlalchemy.orm import Session
from sqlalchemy import func
import models


def get_user_vector(user_id: int, db: Session):
    """
    Xây dựng vector đại diện cho sở thích của user, gộp có trọng số từ:
    - Sản phẩm đã MUA (trọng số 2.0)
    - Sản phẩm đã XEM gần đây (trọng số 1.0, giảm dần trong 14 ngày)
    """
    now = datetime.datetime.utcnow()
    weighted_vectors = []

    purchased = (
        db.query(models.Product)
        .join(models.OrderItem, models.OrderItem.product_id == models.Product.id)
        .join(models.Order, models.Order.id == models.OrderItem.order_id)
        .filter(models.Order.user_id == user_id, models.Product.embedding.isnot(None))
        .all()
    )
    for product in purchased:
        weighted_vectors.append((np.array(product.embedding), 2.0))

    views = (
        db.query(models.ViewHistory, models.Product)
        .join(models.Product, models.Product.id == models.ViewHistory.product_id)
        .filter(models.ViewHistory.user_id == user_id, models.Product.embedding.isnot(None))
        .order_by(models.ViewHistory.viewed_at.desc())
        .limit(20)
        .all()
    )
    for view, product in views:
        days_ago = (now - view.viewed_at).total_seconds() / 86400
        recency_weight = max(0.2, 1.0 - (days_ago / 14))
        weighted_vectors.append((np.array(product.embedding), recency_weight))

    if not weighted_vectors:
        return None

    vectors = np.array([v for v, w in weighted_vectors])
    weights = np.array([w for v, w in weighted_vectors])
    return np.average(vectors, axis=0, weights=weights).tolist()


def get_popular_products(db: Session, exclude_ids=None, top_k=8):
    """Cold start: user chưa có lịch sử -> gợi ý theo sản phẩm bán chạy nhất toàn hệ thống"""
    exclude_ids = exclude_ids or []
    query = (
        db.query(models.Product, func.coalesce(func.sum(models.OrderItem.quantity), 0).label("sold"))
        .outerjoin(models.OrderItem, models.OrderItem.product_id == models.Product.id)
        .group_by(models.Product.id)
        .order_by(func.coalesce(func.sum(models.OrderItem.quantity), 0).desc())
    )
    if exclude_ids:
        query = query.filter(models.Product.id.notin_(exclude_ids))
    return [product for product, sold in query.limit(top_k).all()]


def get_newest_products(db: Session, exclude_ids=None, top_k=8):
    """Phương án cuối cùng khi catalog quá nhỏ: gợi ý sản phẩm mới nhất, kể cả đã mua trước đó
    (hợp lý với ngành thời trang - khách có thể muốn mua lại món đã thích)"""
    exclude_ids = exclude_ids or []
    query = db.query(models.Product).filter(models.Product.stock > 0)
    if exclude_ids:
        query = query.filter(models.Product.id.notin_(exclude_ids))
    return query.order_by(models.Product.created_at.desc()).limit(top_k).all()


def get_personalized_recommendations(user_id: int, db: Session, top_k: int = 8):
    user_vector = get_user_vector(user_id, db)

    purchased_ids = [
        row[0] for row in
        db.query(models.OrderItem.product_id)
        .join(models.Order, models.Order.id == models.OrderItem.order_id)
        .filter(models.Order.user_id == user_id)
        .distinct()
        .all()
    ]

    if user_vector is None:
        results = get_popular_products(db, exclude_ids=purchased_ids, top_k=top_k)
    else:
        query = (
            db.query(models.Product)
            .filter(models.Product.embedding.isnot(None))
            .filter(models.Product.stock > 0)
        )
        if purchased_ids:
            query = query.filter(models.Product.id.notin_(purchased_ids))

        results = query.order_by(models.Product.embedding.cosine_distance(user_vector)).limit(top_k).all()

        if len(results) < top_k:
            existing_ids = [p.id for p in results] + purchased_ids
            results.extend(get_popular_products(db, exclude_ids=existing_ids, top_k=top_k - len(results)))

    # Fallback cuối: nếu vẫn trống hoàn toàn (catalog quá nhỏ / đã mua hết) -> hiện sản phẩm mới nhất, kể cả đã mua
    if not results:
        results = get_newest_products(db, top_k=top_k)

    return results