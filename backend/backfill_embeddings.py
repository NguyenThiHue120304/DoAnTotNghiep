from database import SessionLocal
from embedding import get_embedding, build_product_text
import models

db = SessionLocal()
products = db.query(models.Product).all()

for p in products:
    p.embedding = get_embedding(build_product_text(p))
    print(f"Đã tính embedding cho sản phẩm: {p.name}")

db.commit()
db.close()
print("Hoàn tất!")