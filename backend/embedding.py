from sentence_transformers import SentenceTransformer
from sqlalchemy.orm import Session
import models

print("Đang tải model embedding, có thể mất chút thời gian ở lần chạy đầu tiên...")
model = SentenceTransformer('bkai-foundation-models/vietnamese-bi-encoder')
print("Model embedding đã sẵn sàng.")

def get_embedding(text: str):
    return model.encode(text).tolist()

def build_product_text(product) -> str:
    parts = [product.name]
    if product.description:
        parts.append(product.description)
    parts.append(f"Giá: {product.price} đồng")
    return ". ".join(parts)

def search_similar_products(query: str, db: Session, top_k: int = 5, max_distance: float = 0.6, price_filter=None):
    query_embedding = get_embedding(query)

    q = (
        db.query(
            models.Product,
            models.Product.embedding.cosine_distance(query_embedding).label("distance")
        )
        .filter(models.Product.embedding.isnot(None))
    )

    if price_filter:
        operator, value = price_filter
        if operator == '<=':
            q = q.filter(models.Product.price <= value)
        elif operator == '>=':
            q = q.filter(models.Product.price >= value)

    results = q.order_by("distance").limit(top_k).all()
    filtered_products = [product for product, distance in results if distance <= max_distance]
    return filtered_products