import datetime
from sqlalchemy.orm import Session
from sqlalchemy import func
import models


def get_admin_stats(db: Session, revenue_days: int = 30):
    total_revenue = db.query(
        func.coalesce(func.sum(models.Order.total + models.Order.shipping_fee), 0)
    ).filter(models.Order.status != "cancelled").scalar()

    total_orders = db.query(func.count(models.Order.id)).filter(
        models.Order.status != "cancelled"
    ).scalar()

    total_customers = db.query(func.count(models.User.id)).filter(
        models.User.role == "customer"
    ).scalar()

    total_products = db.query(func.count(models.Product.id)).scalar()

    low_stock_count = db.query(func.count(models.Product.id)).filter(
        models.Product.stock > 0, models.Product.stock <= 5
    ).scalar()

    overview = {
        "total_revenue": float(total_revenue or 0),
        "total_orders": total_orders or 0,
        "total_customers": total_customers or 0,
        "total_products": total_products or 0,
        "low_stock_count": low_stock_count or 0,
    }

    since_date = datetime.datetime.utcnow() - datetime.timedelta(days=revenue_days)
    revenue_rows = (
        db.query(
            func.date(models.Order.order_date).label("day"),
            func.coalesce(func.sum(models.Order.total + models.Order.shipping_fee), 0).label("revenue"),
            func.count(models.Order.id).label("order_count"),
        )
        .filter(models.Order.status != "cancelled", models.Order.order_date >= since_date)
        .group_by(func.date(models.Order.order_date))
        .order_by(func.date(models.Order.order_date))
        .all()
    )
    revenue_by_day = [
        {"date": row.day.strftime("%Y-%m-%d"), "revenue": float(row.revenue), "order_count": row.order_count}
        for row in revenue_rows
    ]

    status_rows = (
        db.query(models.Order.status, func.count(models.Order.id).label("count"))
        .group_by(models.Order.status)
        .all()
    )
    orders_by_status = [{"status": row.status, "count": row.count} for row in status_rows]

    top_rows = (
        db.query(
            models.Product.id,
            models.Product.name,
            func.coalesce(func.sum(models.OrderItem.quantity), 0).label("quantity_sold"),
            func.coalesce(func.sum(models.OrderItem.quantity * models.OrderItem.price), 0).label("revenue"),
        )
        .join(models.OrderItem, models.OrderItem.product_id == models.Product.id)
        .join(models.Order, models.Order.id == models.OrderItem.order_id)
        .filter(models.Order.status != "cancelled")
        .group_by(models.Product.id, models.Product.name)
        .order_by(func.sum(models.OrderItem.quantity).desc())
        .limit(5)
        .all()
    )
    top_products = [
        {"product_id": row.id, "name": row.name, "quantity_sold": row.quantity_sold, "revenue": float(row.revenue)}
        for row in top_rows
    ]

    category_rows = (
        db.query(
            models.Category.name,
            func.coalesce(func.sum(models.OrderItem.quantity * models.OrderItem.price), 0).label("revenue"),
        )
        .join(models.Product, models.Product.category_id == models.Category.id)
        .join(models.OrderItem, models.OrderItem.product_id == models.Product.id)
        .join(models.Order, models.Order.id == models.OrderItem.order_id)
        .filter(models.Order.status != "cancelled")
        .group_by(models.Category.name)
        .order_by(func.sum(models.OrderItem.quantity * models.OrderItem.price).desc())
        .all()
    )
    revenue_by_category = [{"category_name": row.name, "revenue": float(row.revenue)} for row in category_rows]

    total_conversations = db.query(func.count(models.ChatHistory.id)).scalar()
    seven_days_ago = datetime.datetime.utcnow() - datetime.timedelta(days=7)
    conversations_last_7_days = db.query(func.count(models.ChatHistory.id)).filter(
        models.ChatHistory.created_at >= seven_days_ago
    ).scalar()

    chatbot = {
        "total_conversations": total_conversations or 0,
        "conversations_last_7_days": conversations_last_7_days or 0,
    }

    return {
        "overview": overview,
        "revenue_by_day": revenue_by_day,
        "orders_by_status": orders_by_status,
        "top_products": top_products,
        "revenue_by_category": revenue_by_category,
        "chatbot": chatbot,
    }