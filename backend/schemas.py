import datetime

from pydantic import BaseModel
from typing import Optional

class ProductCreate(BaseModel):
    name: str
    description: Optional[str] = None
    price: float
    stock: int = 0
    category_id: Optional[int] = None

class ProductImageResponse(BaseModel):
    id: int
    image_url: str

    class Config:
        from_attributes = True

class ProductVariantResponse(BaseModel):
    id: int
    color_name: str
    image_url: Optional[str] = None
    stock: int

    class Config:
        from_attributes = True
        
class ProductResponse(BaseModel):
    id: int
    name: str
    description: Optional[str] = None
    price: float
    stock: int
    category_id: Optional[int] = None
    images: list[ProductImageResponse] = []
    variants: list[ProductVariantResponse] = []
    
    class Config:
        from_attributes = True
        
class ProductUpdate(BaseModel):
    name: Optional[str] = None
    description: Optional[str] = None
    price: Optional[float] = None
    stock: Optional[int] = None
    
class CategoryCreate(BaseModel):
    name: str
    description: Optional[str] = None
    parent_id: Optional[int] = None

class CategoryResponse(BaseModel):
    id: int
    name: str
    description: Optional[str] = None
    parent_id: Optional[int] = None

    class Config:
        from_attributes = True

class UserRegister(BaseModel):
    full_name: str
    email: str
    password: str

class UserLogin(BaseModel):
    email: str
    password: str

class UserResponse(BaseModel):
    id: int
    full_name: str
    email: str
    role: str

    class Config:
        from_attributes = True

class Token(BaseModel):
    access_token: str
    token_type: str = "bearer"

class CartItemCreate(BaseModel):
    product_id: int
    variant_id: Optional[int] = None
    quantity: int = 1

class CartItemResponse(BaseModel):
    id: int
    product_id: int
    variant_id: Optional[int] = None
    quantity: int

    class Config:
        from_attributes = True

class CartItemUpdate(BaseModel):
    quantity: int

class CartResponse(BaseModel):
    id: int
    user_id: int
    items: list[CartItemResponse] = []

    class Config:
        from_attributes = True
        
class OrderItemResponse(BaseModel):
    id: int
    product_id: int
    variant_id: Optional[int] = None
    quantity: int
    price: float

    class Config:
        from_attributes = True

class OrderResponse(BaseModel):
    id: int
    user_id: int
    order_date: datetime.datetime
    status: str
    total: float
    shipping_fee: float
    items: list[OrderItemResponse] = []

    class Config:
        from_attributes = True

class OrderStatusUpdate(BaseModel):
    status: str
    
class ChatMessage(BaseModel):
    role: str
    content: str

class ChatRequest(BaseModel):
    question: str
    history: list[ChatMessage] = []

class ChatProductInfo(BaseModel):
    id: int
    name: str
    price: float

    class Config:
        from_attributes = True

class ChatResponse(BaseModel):
    answer: str
    products: list[ChatProductInfo]
    
class OrderCreate(BaseModel):
    item_ids: list[int]

class ProductVariantCreate(BaseModel):
    color_name: str
    stock: int = 0

class ProductVariantUpdate(BaseModel):
    color_name: Optional[str] = None
    stock: Optional[int] = None
    
class UserAdminResponse(BaseModel):
    id: int
    full_name: str
    email: str
    role: str
    is_active: bool
    created_at: datetime.datetime

    class Config:
        from_attributes = True

class UserAdminCreate(BaseModel):
    full_name: str
    email: str
    password: str
    role: str = "customer"

class UserAdminUpdate(BaseModel):
    full_name: Optional[str] = None
    role: Optional[str] = None
    is_active: Optional[bool] = None
    lock_reason: Optional[str] = None
    
class AppealCreate(BaseModel):
    email: str
    reason: str

class AppealResponse(BaseModel):
    id: int
    email: str
    reason: str
    status: str
    created_at: datetime.datetime

    class Config:
        from_attributes = True
        
class OAuthLogin(BaseModel):
    token: str
    
class StatsOverview(BaseModel):
    total_revenue: float
    total_orders: int
    total_customers: int
    total_products: int
    low_stock_count: int

class RevenuePoint(BaseModel):
    date: str
    revenue: float
    order_count: int

class OrderStatusCount(BaseModel):
    status: str
    count: int

class TopProduct(BaseModel):
    product_id: int
    name: str
    quantity_sold: int
    revenue: float

class CategoryRevenue(BaseModel):
    category_name: str
    revenue: float

class ChatbotStats(BaseModel):
    total_conversations: int
    conversations_last_7_days: int

class AdminStatsResponse(BaseModel):
    overview: StatsOverview
    revenue_by_day: list[RevenuePoint]
    orders_by_status: list[OrderStatusCount]
    top_products: list[TopProduct]
    revenue_by_category: list[CategoryRevenue]
    chatbot: ChatbotStats