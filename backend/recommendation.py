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


def get_personalized_recommendations(user_id: int, db: Session, top_k: int = 8):
    """
    Chỉ trả về sản phẩm gợi ý cá nhân hóa khi người dùng đã có lịch sử tương tác (xem hoặc mua).
    Nếu là tài khoản mới chưa có dữ liệu hành vi (cold-start) -> trả về danh sách rỗng [].
    """
    user_vector = get_user_vector(user_id, db)

    if user_vector is None:
        return []

    purchased_ids = [
        row[0] for row in
        db.query(models.OrderItem.product_id)
        .join(models.Order, models.Order.id == models.OrderItem.order_id)
        .filter(models.Order.user_id == user_id)
        .distinct()
        .all()
    ]

    query = (
        db.query(models.Product)
        .filter(models.Product.embedding.isnot(None))
        .filter(models.Product.stock > 0)
    )
    if purchased_ids:
        query = query.filter(models.Product.id.notin_(purchased_ids))

    results = (
        query.order_by(models.Product.embedding.cosine_distance(user_vector))
        .limit(top_k)
        .all()
    )

    if not results:
        results = (
            db.query(models.Product)
            .filter(models.Product.embedding.isnot(None))
            .filter(models.Product.stock > 0)
            .order_by(models.Product.embedding.cosine_distance(user_vector))
            .limit(top_k)
            .all()
        )

    return results