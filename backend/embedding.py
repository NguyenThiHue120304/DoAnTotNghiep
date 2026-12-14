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

def search_similar_products(query: str, db: Session, top_k: int = 5, max_distance: float = 0.78, price_filter=None):
    query_embedding = get_embedding(query)

    # 1. Vector semantic search qua pgvector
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

    results = q.order_by("distance").limit(top_k * 2).all()
    vector_products = [product for product, distance in results if distance <= max_distance]

    # 2. Keyword fallback/hybrid matching (ưu tiên sản phẩm có từ khóa trong tên/mô tả)
    words = [w.strip() for w in query.lower().split() if len(w.strip()) >= 3 and w.strip() not in ['tôi', 'bạn', 'mình', 'muốn', 'cần', 'mua', 'cho', 'nào', 'với', 'không', 'được', 'shop', 'hỏi', 'tư', 'vấn']]
    
    keyword_products = []
    if words:
        kw_query = db.query(models.Product)
        if price_filter:
            operator, value = price_filter
            if operator == '<=':
                kw_query = kw_query.filter(models.Product.price <= value)
            elif operator == '>=':
                kw_query = kw_query.filter(models.Product.price >= value)
        
        all_prods = kw_query.all()
        for p in all_prods:
            p_text = f"{p.name} {p.description or ''}".lower()
            if any(w in p_text for w in words):
                keyword_products.append(p)

    # 3. Kết hợp kết quả (ưu tiên sản phẩm vừa khớp vector vừa khớp từ khóa, loại bỏ trùng lặp)
    combined = []
    seen_ids = set()

    for p in keyword_products:
        if p.id not in seen_ids:
            combined.append(p)
            seen_ids.add(p.id)

    for p in vector_products:
        if p.id not in seen_ids:
            combined.append(p)
            seen_ids.add(p.id)

    return combined[:top_k]