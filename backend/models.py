import datetime
from sqlalchemy import (
    Boolean, Column, Integer, String, Float, ForeignKey, DateTime, Text, PrimaryKeyConstraint
)
from sqlalchemy.orm import relationship
from pgvector.sqlalchemy import Vector
from database import Base


class User(Base):
    __tablename__ = "NGUOIDUNG"

    id = Column("maNguoiDung", Integer, primary_key=True, index=True)
    full_name = Column("hoTen", String, nullable=False)
    email = Column("email", String, unique=True, index=True, nullable=False)
    hashed_password = Column("matKhau", String, nullable=True)
    role = Column("vaiTro", String, default="customer")
    is_active = Column("trangThaiTaiKhoan", Boolean, default=True)
    lock_reason = Column("lyDoKhoa", String, nullable=True)
    created_at = Column("ngayTao", DateTime, default=datetime.datetime.utcnow)
    phone = Column("soDienThoai", String, nullable=True)
    address = Column("diaChi", String, nullable=True)
    avatar = Column("anhDaiDien", String, nullable=True)
    @property
    def provider(self):
        return getattr(self, "_provider", "local")

    @provider.setter
    def provider(self, value):
        self._provider = value

    carts = relationship("Cart", back_populates="user")
    orders = relationship("Order", back_populates="user")
    reviews = relationship("Review", back_populates="user")
    view_histories = relationship("ViewHistory", back_populates="user")
    chat_histories = relationship("ChatHistory", back_populates="user")
    live_chat_sessions = relationship("LiveChatSession", back_populates="user")
    appeals = relationship("AccountAppeal", back_populates="user")


class Category(Base):
    __tablename__ = "DANHMUC"

    id = Column("maDanhMuc", Integer, primary_key=True, index=True)
    name = Column("tenDanhMuc", String, nullable=False)
    description = Column("moTa", String, nullable=True)
    parent_id = Column("maDanhMucCha", Integer, ForeignKey('DANHMUC.maDanhMuc'), nullable=True)

    parent = relationship("Category", remote_side=[id], back_populates="children")
    children = relationship("Category", back_populates="parent")
    products = relationship("Product", back_populates="category")


class Product(Base):
    __tablename__ = "SANPHAM"

    id = Column("maSanPham", Integer, primary_key=True, index=True)
    category_id = Column("maDanhMuc", Integer, ForeignKey('DANHMUC.maDanhMuc'), nullable=True)
    name = Column("tenSanPham", String, nullable=False)
    description = Column("moTa", Text, nullable=True)
    price = Column("gia", Float, nullable=False)
    stock = Column("soLuongTon", Integer, default=0)
    embedding = Column("vectorNhung", Vector(768), nullable=True)
    created_at = Column("ngayTao", DateTime, default=datetime.datetime.utcnow)
    updated_at = Column("ngayCapNhat", DateTime, nullable=True, onupdate=datetime.datetime.utcnow)

    category = relationship("Category", back_populates="products")
    images = relationship("ProductImage", back_populates="product", cascade="all, delete-orphan")
    variants = relationship("ProductVariant", back_populates="product", cascade="all, delete-orphan")
    cart_items = relationship("CartItem", back_populates="product")
    order_items = relationship("OrderItem", back_populates="product")
    reviews = relationship("Review", back_populates="product")
    view_histories = relationship("ViewHistory", back_populates="product")
    product_promotions = relationship("ProductPromotion", back_populates="product", cascade="all, delete-orphan")


class ProductImage(Base):
    __tablename__ = "HINHANH"

    id = Column("maHinhAnh", Integer, primary_key=True, index=True)
    product_id = Column("maSanPham", Integer, ForeignKey('SANPHAM.maSanPham'), nullable=False)
    image_url = Column("duongDanAnh", String, nullable=False)
    is_main = Column("anhChinh", Boolean, default=False, nullable=False)

    product = relationship("Product", back_populates="images")


class Promotion(Base):
    __tablename__ = "KHUYENMAI"

    id = Column("maKhuyenMai", Integer, primary_key=True, index=True)
    code = Column("maGiamGia", String, unique=True, nullable=False)
    name = Column("tenKhuyenMai", String, nullable=True)
    description = Column("moTa", String, nullable=True)
    discount_percent = Column("phanTramGiam", Float, default=0)
    start_date = Column("ngayBatDau", DateTime, nullable=True)
    end_date = Column("ngayKetThuc", DateTime, nullable=True)
    is_active = Column("trangThaiChuongTrinh", Boolean, default=True)

    product_promotions = relationship("ProductPromotion", back_populates="promotion", cascade="all, delete-orphan")


class ProductPromotion(Base):
    __tablename__ = "SANPHAMKHUYENMAI"
    __table_args__ = (
        PrimaryKeyConstraint("maSanPham", "maKhuyenMai", name="PK_SANPHAMKHUYENMAI"),
    )

    product_id = Column("maSanPham", Integer, ForeignKey('SANPHAM.maSanPham'), nullable=False)
    promotion_id = Column("maKhuyenMai", Integer, ForeignKey('KHUYENMAI.maKhuyenMai'), nullable=False)
    quantity = Column("soLuong", Integer, default=0)

    product = relationship("Product", back_populates="product_promotions")
    promotion = relationship("Promotion", back_populates="product_promotions")


class ProductVariant(Base):
    __tablename__ = "BIENTHESANPHAM"

    id = Column("maBienThe", Integer, primary_key=True, index=True)
    product_id = Column("maSanPham", Integer, ForeignKey('SANPHAM.maSanPham'), nullable=False)
    color_name = Column("tenMau", String, nullable=False)
    image_url = Column("duongDanAnh", String, nullable=True)
    stock = Column("soLuongTon", Integer, default=0)

    product = relationship("Product", back_populates="variants")
    cart_items = relationship("CartItem", back_populates="variant")
    order_items = relationship("OrderItem", back_populates="variant")


class Cart(Base):
    __tablename__ = "GIOHANG"

    id = Column("maGioHang", Integer, primary_key=True, index=True)
    user_id = Column("maNguoiDung", Integer, ForeignKey('NGUOIDUNG.maNguoiDung'), nullable=False)
    created_at = Column("ngayTao", DateTime, default=datetime.datetime.utcnow)
    updated_at = Column("ngayCapNhat", DateTime, nullable=True, onupdate=datetime.datetime.utcnow)

    user = relationship("User", back_populates="carts")
    items = relationship("CartItem", back_populates="cart", cascade="all, delete-orphan")


class CartItem(Base):
    __tablename__ = "CHITIETGIOHANG"

    id = Column("maChiTietGioHang", Integer, primary_key=True, index=True)
    cart_id = Column("maGioHang", Integer, ForeignKey('GIOHANG.maGioHang'), nullable=False)
    product_id = Column("maSanPham", Integer, ForeignKey('SANPHAM.maSanPham'), nullable=False)
    variant_id = Column("maBienThe", Integer, ForeignKey('BIENTHESANPHAM.maBienThe'), nullable=True)
    quantity = Column("soLuong", Integer, default=1)
    added_at = Column("ngayThem", DateTime, default=datetime.datetime.utcnow)

    cart = relationship("Cart", back_populates="items")
    product = relationship("Product", back_populates="cart_items")
    variant = relationship("ProductVariant", back_populates="cart_items")


class Order(Base):
    __tablename__ = "DONHANG"

    id = Column("maDonHang", Integer, primary_key=True, index=True)
    user_id = Column("maNguoiDung", Integer, ForeignKey('NGUOIDUNG.maNguoiDung'), nullable=False)
    order_date = Column("ngayTao", DateTime, default=datetime.datetime.utcnow)
    status = Column("trangThai", String, default="pending")
    total = Column("tongTienHang", Float, default=0)
    discount_amount = Column("soTienGiam", Float, default=0)
    shipping_fee = Column("phiVanChuyen", Float, default=0)
    grand_total = Column("tongThanhToan", Float, default=0)
    address = Column("diaChi", String, nullable=True)
    payment_method = Column("phuongThucThanhToan", String, default="COD", nullable=False)
    payment_status = Column("trangThaiThanhToan", String, default="UNPAID", nullable=False)
    transaction_code = Column("maGiaoDich", String, nullable=True)
    updated_at = Column("ngayCapNhat", DateTime, nullable=True, onupdate=datetime.datetime.utcnow)

    user = relationship("User", back_populates="orders")
    items = relationship("OrderItem", back_populates="order", cascade="all, delete-orphan")


class OrderItem(Base):
    __tablename__ = "CHITIETDONHANG"

    id = Column("maChiTietDonHang", Integer, primary_key=True, index=True)
    order_id = Column("maDonHang", Integer, ForeignKey('DONHANG.maDonHang'), nullable=False)
    product_id = Column("maSanPham", Integer, ForeignKey('SANPHAM.maSanPham'), nullable=False)
    variant_id = Column("maBienThe", Integer, ForeignKey('BIENTHESANPHAM.maBienThe'), nullable=True)
    quantity = Column("soLuong", Integer, nullable=False)
    price = Column("donGia", Float, nullable=False)
    discount_amount = Column("soTienGiam", Float, default=0)

    order = relationship("Order", back_populates="items")
    product = relationship("Product", back_populates="order_items")
    variant = relationship("ProductVariant", back_populates="order_items")


class Review(Base):
    __tablename__ = "DANHGIA"

    id = Column("maDanhGia", Integer, primary_key=True, index=True)
    product_id = Column("maSanPham", Integer, ForeignKey('SANPHAM.maSanPham'), nullable=False)
    user_id = Column("maNguoiDung", Integer, ForeignKey('NGUOIDUNG.maNguoiDung'), nullable=False)
    order_id = Column("maDonHang", Integer, ForeignKey('DONHANG.maDonHang'), nullable=True)
    rating = Column("soSao", Integer, nullable=False)
    comment = Column("binhLuan", Text, nullable=True)
    created_at = Column("ngayTao", DateTime, default=datetime.datetime.utcnow)
    updated_at = Column("ngayCapNhat", DateTime, nullable=True, onupdate=datetime.datetime.utcnow)

    product = relationship("Product", back_populates="reviews")
    user = relationship("User", back_populates="reviews")
    order = relationship("Order")


class ViewHistory(Base):
    __tablename__ = "LICHSUXEMSANPHAM"

    id = Column("maLuotXem", Integer, primary_key=True, index=True)
    user_id = Column("maNguoiDung", Integer, ForeignKey('NGUOIDUNG.maNguoiDung'), nullable=False)
    product_id = Column("maSanPham", Integer, ForeignKey('SANPHAM.maSanPham'), nullable=False)
    viewed_at = Column("thoiGianXem", DateTime, default=datetime.datetime.utcnow)

    user = relationship("User", back_populates="view_histories")
    product = relationship("Product", back_populates="view_histories")


class ChatHistory(Base):
    __tablename__ = "LICHSUTRUCHUYENAI"

    id = Column("maTroChuyen", Integer, primary_key=True, index=True)
    user_id = Column("maNguoiDung", Integer, ForeignKey('NGUOIDUNG.maNguoiDung'), nullable=True)
    question = Column("cauHoi", Text, nullable=False)
    answer = Column("cauTraLoi", Text, nullable=False)
    created_at = Column("ngayTao", DateTime, default=datetime.datetime.utcnow)
    feedback = Column("phanHoi", Integer, nullable=True)

    user = relationship("User", back_populates="chat_histories")


class AccountAppeal(Base):
    __tablename__ = "KHIEUNAITHAIKHOAN"

    id = Column("maKhieuNai", Integer, primary_key=True, index=True)
    user_id = Column("maNguoiDung", Integer, ForeignKey('NGUOIDUNG.maNguoiDung'), nullable=True)
    email = Column("email", String, nullable=False)
    reason = Column("lyDoKhieuNai", Text, nullable=False)
    status = Column("trangThai", String, default="pending")
    admin_note = Column("ghiChuQuanTriVien", Text, nullable=True)
    created_at = Column("ngayTao", DateTime, default=datetime.datetime.utcnow)
    resolved_at = Column("ngayGiaiQuyet", DateTime, nullable=True)

    user = relationship("User", back_populates="appeals")


class LiveChatSession(Base):
    __tablename__ = "PHIENCHATTRUCTUYEN"

    id = Column("maPhienChat", String, primary_key=True, index=True)
    user_id = Column("maNguoiDung", Integer, ForeignKey('NGUOIDUNG.maNguoiDung'), nullable=True)
    customer_name = Column("tenHienThi", String, default="Khách vãng lai")
    status = Column("trangThai", String, default="bot")
    created_at = Column("ngayTao", DateTime, default=datetime.datetime.utcnow)
    closed_at = Column("ngayDong", DateTime, nullable=True)

    user = relationship("User", back_populates="live_chat_sessions")
    messages = relationship("LiveChatMessage", back_populates="session", cascade="all, delete-orphan")


class LiveChatMessage(Base):
    __tablename__ = "TINNHANCHAT"

    id = Column("maTinNhan", Integer, primary_key=True, index=True)
    session_id = Column("maPhienChat", String, ForeignKey('PHIENCHATTRUCTUYEN.maPhienChat'), nullable=False)
    sender = Column("vaiTroNguoiGui", String, nullable=False)
    text = Column("noiDungTinNhan", Text, nullable=False)
    created_at = Column("ngayTao", DateTime, default=datetime.datetime.utcnow)

    session = relationship("LiveChatSession", back_populates="messages")
