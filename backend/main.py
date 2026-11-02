import uuid
import shutil
from fastapi import UploadFile, File
from fastapi import FastAPI, Depends, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy.orm import Session
from sqlalchemy import func
from database import engine, Base, get_db
from dependencies import get_current_user, require_admin, get_optional_user
from auth import hash_password, verify_password, create_access_token, decode_access_token
import models
import schemas
from embedding import get_embedding, build_product_text, search_similar_products
from chatbot import ask_chatbot
from recommendation import get_personalized_recommendations
from fastapi.staticfiles import StaticFiles
import os
import secrets
from urllib.parse import urlencode
from google.oauth2 import id_token
from google.auth.transport import requests as google_requests
from starlette.concurrency import run_in_threadpool
import requests as http_requests
from stats import get_admin_stats
from fastapi import WebSocket, WebSocketDisconnect
from fastapi.responses import RedirectResponse
from typing import Dict, List

GOOGLE_CLIENT_ID = "1071855246510-beq0d0ni2dkcujn7bub5mlr5acneveiv.apps.googleusercontent.com"

FACEBOOK_APP_ID = os.getenv("FACEBOOK_APP_ID")
FACEBOOK_APP_SECRET = os.getenv("FACEBOOK_APP_SECRET")
FACEBOOK_GRAPH_VERSION = os.getenv("FACEBOOK_GRAPH_VERSION", "v25.0")
FRONTEND_URL = os.getenv("FRONTEND_URL", "http://localhost:5173").rstrip("/")
FACEBOOK_REDIRECT_URI = os.getenv(
    "FACEBOOK_REDIRECT_URI",
    "http://localhost:8000/auth/facebook/callback",
)
Base.metadata.create_all(bind=engine)

app = FastAPI()
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

os.makedirs("uploads", exist_ok=True)
app.mount("/uploads", StaticFiles(directory="uploads"), name="uploads")

@app.get("/")
def read_root():
    return {"message": "Xin chào, backend đã chạy thành công!"}

@app.post("/register", response_model=schemas.UserResponse)
def register(user: schemas.UserRegister, db: Session = Depends(get_db)):
    existing_user = db.query(models.User).filter(models.User.email == user.email).first()
    if existing_user:
        raise HTTPException(status_code=400, detail="Email đã được đăng ký")

    new_user = models.User(
        full_name=user.full_name,
        email=user.email,
        hashed_password=hash_password(user.password),
        role="customer"
    )
    db.add(new_user)
    db.commit()
    db.refresh(new_user)
    return new_user

@app.post("/login", response_model=schemas.Token)
def login(user_login: schemas.UserLogin, db: Session = Depends(get_db)):
    user = db.query(models.User).filter(models.User.email == user_login.email).first()

    if user is None:
        raise HTTPException(status_code=401, detail="Email hoặc mật khẩu không đúng")

    if not user.is_active:
        raise HTTPException(
            status_code=403,
            detail={
                "message": "Tài khoản của bạn đã bị khóa.",
                "reason": user.lock_reason or "Không có lý do cụ thể.",
                "email": user.email
            }
        )

    if not verify_password(user_login.password, user.hashed_password):
        raise HTTPException(status_code=401, detail="Email hoặc mật khẩu không đúng")

    access_token = create_access_token(data={"sub": user.email, "role": user.role})
    return {"access_token": access_token, "token_type": "bearer"}

@app.post("/products", response_model=schemas.ProductResponse)
def create_product(product: schemas.ProductCreate, db: Session = Depends(get_db), current_admin: models.User = Depends(require_admin)):
    new_product = models.Product(
        name=product.name,
        description=product.description,
        price=product.price,
        stock=product.stock,
        category_id=product.category_id
    )
    new_product.embedding = get_embedding(build_product_text(new_product))
    db.add(new_product)
    db.commit()
    db.refresh(new_product)
    return new_product

@app.get("/products", response_model=list[schemas.ProductResponse])
def get_products(db: Session = Depends(get_db)):
    return db.query(models.Product).all()

@app.get("/products/{product_id}", response_model=schemas.ProductResponse)
def get_product_detail(product_id: int, db: Session = Depends(get_db), current_user: models.User = Depends(get_optional_user)):
    product = db.query(models.Product).filter(models.Product.id == product_id).first()
    if product is None:
        raise HTTPException(status_code=404, detail="Không tìm thấy sản phẩm")

    if current_user:
        db.add(models.ViewHistory(user_id=current_user.id, product_id=product_id))
        db.commit()

    return product

@app.delete("/products/{product_id}")
def delete_product(product_id: int, db: Session = Depends(get_db), current_admin: models.User = Depends(require_admin)):
    product = db.query(models.Product).filter(models.Product.id == product_id).first()
    if product is None:
        return {"error": "Không tìm thấy sản phẩm"}
    db.delete(product)
    db.commit()
    return {"message": f"Đã xóa sản phẩm id={product_id}"}

@app.put("/products/{product_id}", response_model=schemas.ProductResponse)
def update_product(product_id: int, product_update: schemas.ProductUpdate, db: Session = Depends(get_db), current_admin: models.User = Depends(require_admin)):
    product = db.query(models.Product).filter(models.Product.id == product_id).first()
    if product is None:
        raise HTTPException(status_code=404, detail="Không tìm thấy sản phẩm")

    update_data = product_update.model_dump(exclude_unset=True)
    for key, value in update_data.items():
        setattr(product, key, value)

    product.embedding = get_embedding(build_product_text(product))

    db.commit()
    db.refresh(product)
    return product

@app.post("/categories", response_model=schemas.CategoryResponse)
def create_category(category: schemas.CategoryCreate, db: Session = Depends(get_db), current_admin: models.User = Depends(require_admin)):
    new_category = models.Category(**category.model_dump())
    db.add(new_category)
    db.commit()
    db.refresh(new_category)
    return new_category

@app.get("/categories", response_model=list[schemas.CategoryResponse])
def get_categories(db: Session = Depends(get_db)):
    return db.query(models.Category).all()

@app.put("/categories/{category_id}", response_model=schemas.CategoryResponse)
def update_category(category_id: int, category: schemas.CategoryCreate, db: Session = Depends(get_db), current_admin: models.User = Depends(require_admin)):
    cat = db.query(models.Category).filter(models.Category.id == category_id).first()
    if cat is None:
        raise HTTPException(status_code=404, detail="Không tìm thấy danh mục")
    for key, value in category.model_dump().items():
        setattr(cat, key, value)
    db.commit()
    db.refresh(cat)
    return cat

@app.delete("/categories/{category_id}")
def delete_category(category_id: int, db: Session = Depends(get_db), current_admin: models.User = Depends(require_admin)):
    cat = db.query(models.Category).filter(models.Category.id == category_id).first()
    if cat is None:
        raise HTTPException(status_code=404, detail="Không tìm thấy danh mục")
    db.delete(cat)
    db.commit()
    return {"message": f"Đã xóa danh mục id={category_id}"}

def get_or_create_cart(user_id: int, db: Session):
    """Lấy giỏ hàng hiện có của user, nếu chưa có thì tự tạo mới"""
    cart = db.query(models.Cart).filter(models.Cart.user_id == user_id).first()
    if cart is None:
        cart = models.Cart(user_id=user_id)
        db.add(cart)
        db.commit()
        db.refresh(cart)
    return cart


@app.get("/cart", response_model=schemas.CartResponse)
def get_cart(db: Session = Depends(get_db), current_user: models.User = Depends(get_current_user)):
    cart = get_or_create_cart(current_user.id, db)
    return cart


@app.post("/cart/items", response_model=schemas.CartResponse)
def add_to_cart(item: schemas.CartItemCreate, db: Session = Depends(get_db), current_user: models.User = Depends(get_current_user)):
    cart = get_or_create_cart(current_user.id, db)

    product = db.query(models.Product).filter(models.Product.id == item.product_id).first()
    if product is None:
        raise HTTPException(status_code=404, detail="Không tìm thấy sản phẩm")

    variant = None
    if item.variant_id:
        variant = db.query(models.ProductVariant).filter(
            models.ProductVariant.id == item.variant_id,
            models.ProductVariant.product_id == item.product_id
        ).first()
        if variant is None:
            raise HTTPException(status_code=404, detail="Màu sắc không hợp lệ cho sản phẩm này")

    if product.variants and not variant:
        raise HTTPException(status_code=400, detail="Vui lòng chọn màu sắc trước khi thêm vào giỏ hàng")

    existing_item = db.query(models.CartItem).filter(
        models.CartItem.cart_id == cart.id,
        models.CartItem.product_id == item.product_id,
        models.CartItem.variant_id == item.variant_id
    ).first()

    if existing_item:
        existing_item.quantity += item.quantity
    else:
        new_item = models.CartItem(cart_id=cart.id, product_id=item.product_id, variant_id=item.variant_id, quantity=item.quantity)
        db.add(new_item)

    db.commit()
    db.refresh(cart)
    return cart

@app.put("/cart/items/{item_id}", response_model=schemas.CartResponse)
def update_cart_item(item_id: int, item_update: schemas.CartItemUpdate, db: Session = Depends(get_db), current_user: models.User = Depends(get_current_user)):
    cart = get_or_create_cart(current_user.id, db)

    cart_item = db.query(models.CartItem).filter(
        models.CartItem.id == item_id,
        models.CartItem.cart_id == cart.id
    ).first()

    if cart_item is None:
        raise HTTPException(status_code=404, detail="Không tìm thấy sản phẩm trong giỏ hàng")

    cart_item.quantity = item_update.quantity
    db.commit()
    db.refresh(cart)
    return cart


@app.delete("/cart/items/{item_id}", response_model=schemas.CartResponse)
def remove_cart_item(item_id: int, db: Session = Depends(get_db), current_user: models.User = Depends(get_current_user)):
    cart = get_or_create_cart(current_user.id, db)

    cart_item = db.query(models.CartItem).filter(
        models.CartItem.id == item_id,
        models.CartItem.cart_id == cart.id
    ).first()

    if cart_item is None:
        raise HTTPException(status_code=404, detail="Không tìm thấy sản phẩm trong giỏ hàng")

    db.delete(cart_item)
    db.commit()
    db.refresh(cart)
    return cart

@app.post("/orders", response_model=schemas.OrderResponse)
def create_order(order_request: schemas.OrderCreate, db: Session = Depends(get_db), current_user: models.User = Depends(get_current_user)):
    cart = get_or_create_cart(current_user.id, db)

    selected_items = [item for item in cart.items if item.id in order_request.item_ids]
    if not selected_items:
        raise HTTPException(status_code=400, detail="Vui lòng chọn ít nhất 1 sản phẩm để đặt hàng")

    for cart_item in selected_items:
        product = db.query(models.Product).filter(models.Product.id == cart_item.product_id).first()
        if product is None:
            raise HTTPException(status_code=404, detail=f"Sản phẩm id={cart_item.product_id} không tồn tại")
        if cart_item.variant_id:
            variant = db.query(models.ProductVariant).filter(models.ProductVariant.id == cart_item.variant_id).first()
            if variant is None or variant.stock < cart_item.quantity:
                raise HTTPException(status_code=400, detail=f"Màu đã chọn của '{product.name}' không đủ tồn kho")
        elif product.stock < cart_item.quantity:
            raise HTTPException(status_code=400, detail=f"Sản phẩm '{product.name}' không đủ tồn kho")

    new_order = models.Order(user_id=current_user.id, status="pending", total=0, shipping_fee=0)
    db.add(new_order)
    db.commit()
    db.refresh(new_order)

    total = 0
    for cart_item in selected_items:
        product = db.query(models.Product).filter(models.Product.id == cart_item.product_id).first()
        order_item = models.OrderItem(
            order_id=new_order.id, product_id=product.id, variant_id=cart_item.variant_id,
            quantity=cart_item.quantity, price=product.price
        )
        db.add(order_item)

        if cart_item.variant_id:
            variant = db.query(models.ProductVariant).filter(models.ProductVariant.id == cart_item.variant_id).first()
            variant.stock -= cart_item.quantity
        else:
            product.stock -= cart_item.quantity

        total += product.price * cart_item.quantity

    shipping_fee = 0 if total >= 500000 else 30000
    new_order.total = total
    new_order.shipping_fee = shipping_fee
    db.commit()

    for cart_item in selected_items:
        db.delete(cart_item)
    db.commit()
    db.refresh(new_order)

    return new_order

@app.get("/orders", response_model=list[schemas.OrderResponse])
def get_my_orders(db: Session = Depends(get_db), current_user: models.User = Depends(get_current_user)):
    return db.query(models.Order).filter(models.Order.user_id == current_user.id).all()


@app.get("/orders/{order_id}", response_model=schemas.OrderResponse)
def get_order_detail(order_id: int, db: Session = Depends(get_db), current_user: models.User = Depends(get_current_user)):
    order = db.query(models.Order).filter(models.Order.id == order_id).first()
    if order is None:
        raise HTTPException(status_code=404, detail="Không tìm thấy đơn hàng")

    if order.user_id != current_user.id and current_user.role != "admin":
        raise HTTPException(status_code=403, detail="Bạn không có quyền xem đơn hàng này")

    return order


@app.get("/admin/orders", response_model=list[schemas.OrderResponse])
def get_all_orders(db: Session = Depends(get_db), current_admin: models.User = Depends(require_admin)):
    return db.query(models.Order).all()


@app.put("/admin/orders/{order_id}/status", response_model=schemas.OrderResponse)
def update_order_status(order_id: int, status_update: schemas.OrderStatusUpdate, db: Session = Depends(get_db), current_admin: models.User = Depends(require_admin)):
    order = db.query(models.Order).filter(models.Order.id == order_id).first()
    if order is None:
        raise HTTPException(status_code=404, detail="Không tìm thấy đơn hàng")

    valid_statuses = ["pending", "paid", "shipped", "completed", "cancelled"]
    if status_update.status not in valid_statuses:
        raise HTTPException(status_code=400, detail=f"Trạng thái không hợp lệ, phải là 1 trong: {valid_statuses}")

    order.status = status_update.status
    db.commit()
    db.refresh(order)
    return order

@app.get("/products/search", response_model=list[schemas.ProductResponse])
def search_products(q: str, db: Session = Depends(get_db)):
    """Tìm kiếm sản phẩm theo ngữ nghĩa - dùng để test riêng bước Retrieval trước khi ghép chatbot"""
    return search_similar_products(q, db, top_k=5)

@app.post("/chat", response_model=schemas.ChatResponse)
def chat(chat_request: schemas.ChatRequest, db: Session = Depends(get_db)):
    result = ask_chatbot(chat_request.question, db, history=chat_request.history)

    chat_log = models.ChatHistory(
        user_id=None,
        question=chat_request.question,
        answer=result["answer"]
    )
    db.add(chat_log)
    db.commit()

    return {
        "answer": result["answer"],
        "products": result["products"]
    }
    
@app.get("/me", response_model=schemas.UserResponse)
def get_me(current_user: models.User = Depends(get_current_user)):
    return current_user

@app.get("/recommendations", response_model=list[schemas.ProductResponse])
def get_recommendations(db: Session = Depends(get_db), current_user: models.User = Depends(get_current_user)):
    return get_personalized_recommendations(current_user.id, db, top_k=8)

@app.post("/products/{product_id}/images", response_model=list[schemas.ProductImageResponse])
def upload_product_images(
    product_id: int,
    files: list[UploadFile] = File(...),
    db: Session = Depends(get_db),
    current_admin: models.User = Depends(require_admin)
):
    product = db.query(models.Product).filter(models.Product.id == product_id).first()
    if product is None:
        raise HTTPException(status_code=404, detail="Không tìm thấy sản phẩm")

    existing_count = db.query(models.ProductImage).filter(models.ProductImage.product_id == product_id).count()
    if existing_count + len(files) > 10:
        raise HTTPException(
            status_code=400,
            detail=f"Mỗi sản phẩm tối đa 10 ảnh (hiện có {existing_count}, không thể thêm {len(files)} ảnh nữa)"
        )

    saved_images = []
    for file in files:
        extension = file.filename.split(".")[-1] if "." in file.filename else "jpg"
        unique_filename = f"{uuid.uuid4().hex}.{extension}"
        file_path = f"uploads/{unique_filename}"

        with open(file_path, "wb") as buffer:
            shutil.copyfileobj(file.file, buffer)

        new_image = models.ProductImage(product_id=product_id, image_url=f"/uploads/{unique_filename}")
        db.add(new_image)
        saved_images.append(new_image)

    db.commit()
    for img in saved_images:
        db.refresh(img)
    return saved_images


@app.delete("/products/{product_id}/images/{image_id}")
def delete_product_image(product_id: int, image_id: int, db: Session = Depends(get_db), current_admin: models.User = Depends(require_admin)):
    image = db.query(models.ProductImage).filter(
        models.ProductImage.id == image_id,
        models.ProductImage.product_id == product_id
    ).first()
    if image is None:
        raise HTTPException(status_code=404, detail="Không tìm thấy ảnh")

    file_path = image.image_url.lstrip("/")
    if os.path.exists(file_path):
        os.remove(file_path)

    db.delete(image)
    db.commit()
    return {"message": "Đã xóa ảnh"}

@app.post("/products/{product_id}/variants", response_model=schemas.ProductVariantResponse)
def create_variant(product_id: int, variant: schemas.ProductVariantCreate, db: Session = Depends(get_db), current_admin: models.User = Depends(require_admin)):
    product = db.query(models.Product).filter(models.Product.id == product_id).first()
    if product is None:
        raise HTTPException(status_code=404, detail="Không tìm thấy sản phẩm")

    current_total = db.query(func.coalesce(func.sum(models.ProductVariant.stock), 0)).filter(
        models.ProductVariant.product_id == product_id
    ).scalar()

    if current_total + variant.stock > product.stock:
        remaining = product.stock - current_total
        raise HTTPException(
            status_code=400,
            detail=f"Tổng tồn kho các màu ({current_total + variant.stock}) vượt quá tồn kho sản phẩm ({product.stock}). Chỉ còn có thể phân bổ tối đa {remaining} cho màu mới."
        )

    new_variant = models.ProductVariant(product_id=product_id, color_name=variant.color_name, stock=variant.stock)
    db.add(new_variant)
    db.commit()
    db.refresh(new_variant)
    return new_variant

@app.put("/products/{product_id}/variants/{variant_id}", response_model=schemas.ProductVariantResponse)
def update_variant(product_id: int, variant_id: int, variant_update: schemas.ProductVariantUpdate, db: Session = Depends(get_db), current_admin: models.User = Depends(require_admin)):
    variant = db.query(models.ProductVariant).filter(
        models.ProductVariant.id == variant_id, models.ProductVariant.product_id == product_id
    ).first()
    if variant is None:
        raise HTTPException(status_code=404, detail="Không tìm thấy màu sắc này")

    update_data = variant_update.model_dump(exclude_unset=True)

    if "stock" in update_data:
        product = db.query(models.Product).filter(models.Product.id == product_id).first()
        other_total = db.query(func.coalesce(func.sum(models.ProductVariant.stock), 0)).filter(
            models.ProductVariant.product_id == product_id,
            models.ProductVariant.id != variant_id
        ).scalar()

        if other_total + update_data["stock"] > product.stock:
            remaining = product.stock - other_total
            raise HTTPException(
                status_code=400,
                detail=f"Tổng tồn kho các màu sẽ vượt quá tồn kho sản phẩm ({product.stock}). Màu này chỉ có thể tối đa {remaining}."
            )

    for key, value in update_data.items():
        setattr(variant, key, value)
    db.commit()
    db.refresh(variant)
    return variant


@app.delete("/products/{product_id}/variants/{variant_id}")
def delete_variant(product_id: int, variant_id: int, db: Session = Depends(get_db), current_admin: models.User = Depends(require_admin)):
    variant = db.query(models.ProductVariant).filter(
        models.ProductVariant.id == variant_id, models.ProductVariant.product_id == product_id
    ).first()
    if variant is None:
        raise HTTPException(status_code=404, detail="Không tìm thấy màu sắc này")
    if variant.image_url:
        file_path = variant.image_url.lstrip("/")
        if os.path.exists(file_path):
            os.remove(file_path)
    db.delete(variant)
    db.commit()
    return {"message": "Đã xóa màu sắc"}


@app.post("/products/{product_id}/variants/{variant_id}/image", response_model=schemas.ProductVariantResponse)
def upload_variant_image(product_id: int, variant_id: int, file: UploadFile = File(...), db: Session = Depends(get_db), current_admin: models.User = Depends(require_admin)):
    variant = db.query(models.ProductVariant).filter(
        models.ProductVariant.id == variant_id, models.ProductVariant.product_id == product_id
    ).first()
    if variant is None:
        raise HTTPException(status_code=404, detail="Không tìm thấy màu sắc này")

    if variant.image_url:
        old_path = variant.image_url.lstrip("/")
        if os.path.exists(old_path):
            os.remove(old_path)

    extension = file.filename.split(".")[-1] if "." in file.filename else "jpg"
    unique_filename = f"{uuid.uuid4().hex}.{extension}"
    file_path = f"uploads/{unique_filename}"
    with open(file_path, "wb") as buffer:
        shutil.copyfileobj(file.file, buffer)

    variant.image_url = f"/uploads/{unique_filename}"
    db.commit()
    db.refresh(variant)
    return variant

@app.get("/admin/users", response_model=list[schemas.UserAdminResponse])
def get_all_users(db: Session = Depends(get_db), current_admin: models.User = Depends(require_admin)):
    return db.query(models.User).order_by(models.User.id).all()


@app.post("/admin/users", response_model=schemas.UserAdminResponse)
def admin_create_user(user: schemas.UserAdminCreate, db: Session = Depends(get_db), current_admin: models.User = Depends(require_admin)):
    existing = db.query(models.User).filter(models.User.email == user.email).first()
    if existing:
        raise HTTPException(status_code=400, detail="Email đã được đăng ký")

    new_user = models.User(
        full_name=user.full_name,
        email=user.email,
        hashed_password=hash_password(user.password),
        role=user.role,
    )
    db.add(new_user)
    db.commit()
    db.refresh(new_user)
    return new_user


@app.put("/admin/users/{user_id}", response_model=schemas.UserAdminResponse)
def admin_update_user(user_id: int, user_update: schemas.UserAdminUpdate, db: Session = Depends(get_db), current_admin: models.User = Depends(require_admin)):
    target = db.query(models.User).filter(models.User.id == user_id).first()
    if target is None:
        raise HTTPException(status_code=404, detail="Không tìm thấy người dùng")

    update_data = user_update.model_dump(exclude_unset=True)

    if target.id == current_admin.id and (update_data.get("is_active") is False or update_data.get("role") == "customer"):
        raise HTTPException(status_code=400, detail="Không thể tự khóa hoặc hạ quyền tài khoản của chính mình")

    if "is_active" in update_data:
        if update_data["is_active"] is False:
            target.lock_reason = update_data.get("lock_reason", "Vi phạm chính sách.")
        else:
            target.lock_reason = None

    for key, value in update_data.items():
        if hasattr(target, key):
            setattr(target, key, value)
    db.commit()
    db.refresh(target)
    return target


@app.delete("/admin/users/{user_id}")
def admin_delete_user(user_id: int, db: Session = Depends(get_db), current_admin: models.User = Depends(require_admin)):
    if user_id == current_admin.id:
        raise HTTPException(status_code=400, detail="Không thể xóa tài khoản của chính mình")

    target = db.query(models.User).filter(models.User.id == user_id).first()
    if target is None:
        raise HTTPException(status_code=404, detail="Không tìm thấy người dùng")

    has_orders = db.query(models.Order).filter(models.Order.user_id == user_id).first() is not None
    if has_orders:
        raise HTTPException(
            status_code=400,
            detail="Người dùng này đã có đơn hàng, xóa sẽ làm mất dữ liệu lịch sử. Hãy khóa tài khoản thay vì xóa."
        )

    db.delete(target)
    db.commit()
    return {"message": "Đã xóa người dùng"}

@app.post("/appeals")
def create_appeal(appeal: schemas.AppealCreate, db: Session = Depends(get_db)):
    new_appeal = models.AccountAppeal(email=appeal.email, reason=appeal.reason)
    db.add(new_appeal)
    db.commit()
    return {"message": "Kháng nghị của bạn đã được gửi."}

@app.get("/admin/appeals")
def get_appeals(db: Session = Depends(get_db), current_admin: models.User = Depends(require_admin)):
    return db.query(models.AccountAppeal).all()

@app.post("/auth/google", response_model=schemas.Token)
def login_google(data: schemas.OAuthLogin, db: Session = Depends(get_db)):
    try:
        id_info = id_token.verify_oauth2_token(data.token, google_requests.Request(), GOOGLE_CLIENT_ID)
        email = id_info.get("email")
        name = id_info.get("name")
    except ValueError:
        raise HTTPException(status_code=400, detail="Token Google không hợp lệ")

    user = db.query(models.User).filter(models.User.email == email).first()
    
    if not user:
        user = models.User(full_name=name, email=email, provider="google")
        db.add(user)
        db.commit()
        db.refresh(user)

    if not user.is_active:
        raise HTTPException(status_code=403, detail={"message": "Bị khóa", "reason": user.lock_reason, "email": email})

    access_token = create_access_token(data={"sub": user.email, "role": user.role})
    return {"access_token": access_token, "token_type": "bearer"}

def facebook_error_redirect(message: str):
    """Đưa lỗi OAuth về trang login để frontend hiển thị thay vì trả JSON trắng."""
    return RedirectResponse(
        url=f"{FRONTEND_URL}/login?{urlencode({'facebook_error': message})}",
        status_code=302,
    )


@app.get("/auth/facebook/start")
def facebook_login_start():
    """Bắt đầu Facebook Login bằng OAuth Authorization Code."""
    if not FACEBOOK_APP_ID or not FACEBOOK_APP_SECRET:
        return facebook_error_redirect(
            "Backend chưa cấu hình FACEBOOK_APP_ID/FACEBOOK_APP_SECRET trong file .env."
        )

    state = create_access_token(
        data={
            "purpose": "facebook_login",
            "nonce": secrets.token_urlsafe(24),
        }
    )

    params = {
        "client_id": FACEBOOK_APP_ID,
        "redirect_uri": FACEBOOK_REDIRECT_URI,
        "state": state,
        "scope": "email,public_profile",
        "response_type": "code",
        "auth_type": "rerequest",
    }

    facebook_url = (
        f"https://www.facebook.com/{FACEBOOK_GRAPH_VERSION}/dialog/oauth?"
        f"{urlencode(params)}"
    )
    return RedirectResponse(url=facebook_url, status_code=302)


@app.get("/auth/facebook/callback")
def facebook_login_callback(
    code: str | None = None,
    state: str | None = None,
    error: str | None = None,
    error_description: str | None = None,
    db: Session = Depends(get_db),
):
    """Facebook callback: code -> Facebook token -> profile -> website JWT."""
    if error:
        return facebook_error_redirect(
            error_description or f"Facebook từ chối đăng nhập: {error}"
        )

    if not code or not state:
        return facebook_error_redirect(
            "Facebook không trả về code/state hợp lệ."
        )

    # Kiểm tra state JWT.
    try:
        state_data = decode_access_token(state)
        if state_data.get("purpose") != "facebook_login":
            return facebook_error_redirect("State Facebook không hợp lệ.")
    except Exception:
        return facebook_error_redirect(
            "Phiên đăng nhập Facebook đã hết hạn hoặc không hợp lệ."
        )

    if not FACEBOOK_APP_ID or not FACEBOOK_APP_SECRET:
        return facebook_error_redirect(
            "Backend chưa cấu hình Facebook App ID/App Secret."
        )

    graph_base = f"https://graph.facebook.com/{FACEBOOK_GRAPH_VERSION}"

    # 1. Đổi authorization code thành access token.
    try:
        token_resp = http_requests.get(
            f"{graph_base}/oauth/access_token",
            params={
                "client_id": FACEBOOK_APP_ID,
                "client_secret": FACEBOOK_APP_SECRET,
                "redirect_uri": FACEBOOK_REDIRECT_URI,
                "code": code,
            },
            timeout=15,
        )
    except http_requests.RequestException as exc:
        print("[FACEBOOK TOKEN ERROR]", repr(exc))
        return facebook_error_redirect("Không thể kết nối tới Facebook.")

    try:
        token_data = token_resp.json()
    except ValueError:
        token_data = {}

    if token_resp.status_code >= 400 or "access_token" not in token_data:
        detail = token_data.get("error", {}).get("message")
        print("[FACEBOOK TOKEN ERROR]", token_resp.status_code, token_data)
        return facebook_error_redirect(
            detail or "Facebook không cấp được access token."
        )

    facebook_access_token = token_data["access_token"]

    # 2. Lấy thông tin tài khoản Facebook.
    try:
        profile_resp = http_requests.get(
            f"{graph_base}/me",
            params={
                "fields": "id,name,email",
                "access_token": facebook_access_token,
            },
            timeout=15,
        )
    except http_requests.RequestException as exc:
        print("[FACEBOOK PROFILE ERROR]", repr(exc))
        return facebook_error_redirect(
            "Không thể lấy thông tin tài khoản Facebook."
        )

    try:
        profile = profile_resp.json()
    except ValueError:
        profile = {}

    if profile_resp.status_code >= 400:
        detail = profile.get("error", {}).get("message")
        print("[FACEBOOK PROFILE ERROR]", profile_resp.status_code, profile)
        return facebook_error_redirect(
            detail or "Facebook không trả về thông tin tài khoản."
        )

    email = profile.get("email")
    name = profile.get("name") or "Facebook User"

    if not email:
        return facebook_error_redirect(
            "Facebook không cung cấp email. Hãy cấp quyền email cho ứng dụng rồi thử lại."
        )

    user = db.query(models.User).filter(models.User.email == email).first()

    if not user:
        user = models.User(
            full_name=name,
            email=email,
            provider="facebook",
            role="customer",
        )
        db.add(user)
        db.commit()
        db.refresh(user)
    else:
        user.full_name = name
        user.provider = "facebook"
        db.commit()
        db.refresh(user)

    if not user.is_active:
        return facebook_error_redirect(
            f"Tài khoản {email} đang bị khóa. Vui lòng đăng nhập bằng email để gửi kháng nghị."
        )

    website_token = create_access_token(
        data={
            "sub": user.email,
            "role": user.role,
        }
    )

    return RedirectResponse(
        url=f"{FRONTEND_URL}/login?{urlencode({'facebook_token': website_token})}",
        status_code=302,
    )


@app.post("/auth/facebook", response_model=schemas.Token)
def login_facebook(data: schemas.OAuthLogin, db: Session = Depends(get_db)):
    fb_url = f"https://graph.facebook.com/me?fields=id,name,email&access_token={data.token}"
    resp = http_requests.get(fb_url)
    if resp.status_code != 200:
        raise HTTPException(status_code=400, detail="Token Facebook không hợp lệ")
        
    fb_data = resp.json()
    email = fb_data.get("email")
    name = fb_data.get("name")
    
    if not email:
        raise HTTPException(status_code=400, detail="Tài khoản Facebook của bạn chưa liên kết Email")

    user = db.query(models.User).filter(models.User.email == email).first()
    
    if not user:
        user = models.User(full_name=name, email=email, provider="facebook")
        db.add(user)
        db.commit()
        db.refresh(user)

    if not user.is_active:
        raise HTTPException(status_code=403, detail={"message": "Bị khóa", "reason": user.lock_reason, "email": email})

    access_token = create_access_token(data={"sub": user.email, "role": user.role})
    return {"access_token": access_token, "token_type": "bearer"}

@app.get("/admin/stats", response_model=schemas.AdminStatsResponse)
def admin_stats(days: int = 30, db: Session = Depends(get_db), current_admin: models.User = Depends(require_admin)):
    return get_admin_stats(db, revenue_days=days)

class ConnectionManager:
    def __init__(self):
        self.active_users: Dict[str, WebSocket] = {}
        self.active_admins: List[WebSocket] = []

    async def connect_user(self, websocket: WebSocket, session_id: str):
        await websocket.accept()
        self.active_users[session_id] = websocket

    async def connect_admin(self, websocket: WebSocket):
        await websocket.accept()
        self.active_admins.append(websocket)

    def disconnect_user(self, session_id: str, websocket: WebSocket):
        if session_id in self.active_users and self.active_users[session_id] == websocket:
            del self.active_users[session_id]

    def disconnect_admin(self, websocket: WebSocket):
        if websocket in self.active_admins:
            self.active_admins.remove(websocket)

    async def broadcast_to_admins(self, message: dict):
        for admin in self.active_admins:
            try:
                await admin.send_json(message)
            except:
                pass

    async def send_to_user(self, session_id: str, message: dict):
        if session_id in self.active_users:
            try:
                await self.active_users[session_id].send_json(message)
            except:
                pass

manager = ConnectionManager()

@app.websocket("/ws/chat/user/{session_id}")
async def websocket_user_endpoint(websocket: WebSocket, session_id: str, name: str = None, db: Session = Depends(get_db)):
    await manager.connect_user(websocket, session_id)
    
    session = db.query(models.LiveChatSession).filter(models.LiveChatSession.id == session_id).first()
    
    if not session:
        customer_name = name if name else f"Khách vãng lai {db.query(models.LiveChatSession).count() + 1}"
        session = models.LiveChatSession(id=session_id, customer_name=customer_name, status="bot")
        db.add(session)
        db.commit()
    elif name and session.customer_name != name:
        session.customer_name = name
        db.commit()

    try:
        while True:
            data = await websocket.receive_json()
            text = data.get("text")
            
            if text == "/request_admin":
                session.status = "waiting"
                db.commit()
                await manager.broadcast_to_admins({"type": "session_update"})
                await manager.send_to_user(session_id, {"sender": "system", "text": "Đã kết nối, vui lòng chờ nhân viên hỗ trợ..."})
                continue

            msg = models.LiveChatMessage(session_id=session_id, sender="user", text=text)
            db.add(msg)
            db.commit()

            await manager.broadcast_to_admins({
                "type": "new_message",
                "session_id": session_id,
                "sender": "user",
                "text": text
            })

            if session.status == "bot":
                history = db.query(models.LiveChatMessage).filter(models.LiveChatMessage.session_id == session_id).order_by(models.LiveChatMessage.created_at).all()
                chat_req_history = [
                    schemas.ChatMessage(role="user" if m.sender == "user" else "assistant", content=m.text) 
                    for m in history[:-1]
                ]
                
                bot_response = await run_in_threadpool(ask_chatbot, text, db, chat_req_history)
                
                bot_msg = models.LiveChatMessage(session_id=session_id, sender="bot", text=bot_response["answer"])
                db.add(bot_msg)
                db.commit()
                
                safe_products = [
                    {"id": p.id, "name": p.name, "price": p.price}
                    for p in bot_response.get("products", [])
                ]
                
                await manager.send_to_user(session_id, {
                    "sender": "bot",
                    "text": bot_response["answer"],
                    "products": safe_products
                })
                
                await manager.broadcast_to_admins({
                    "type": "new_message",
                    "session_id": session_id,
                    "sender": "bot",
                    "text": bot_response["answer"]
                })
                
    except WebSocketDisconnect:
        manager.disconnect_user(session_id, websocket)

@app.get("/admin/live-chats")
def get_live_chats(db: Session = Depends(get_db)):
    sessions = db.query(models.LiveChatSession).order_by(models.LiveChatSession.created_at.desc()).all()
    result = []
    for s in sessions:
        messages = db.query(models.LiveChatMessage).filter(models.LiveChatMessage.session_id == s.id).order_by(models.LiveChatMessage.created_at).all()
        result.append({
            "id": s.id,
            "customer_name": s.customer_name,
            "status": s.status,
            "messages": [{"sender": m.sender, "text": m.text, "created_at": m.created_at} for m in messages]
        })
    return result

@app.delete("/admin/live-chats/{session_id}")
def delete_live_chat(session_id: str, db: Session = Depends(get_db)):
    session = db.query(models.LiveChatSession).filter(models.LiveChatSession.id == session_id).first()
    if session:
        db.delete(session)
        db.commit()
        return {"message": "Đã xóa cuộc trò chuyện"}
    raise HTTPException(status_code=404)