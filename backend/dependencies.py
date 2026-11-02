from fastapi import Depends, HTTPException
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from sqlalchemy.orm import Session
from database import get_db
from auth import decode_access_token
import models

security = HTTPBearer()

def get_current_user(credentials: HTTPAuthorizationCredentials = Depends(security), db: Session = Depends(get_db)):
    token = credentials.credentials
    try:
        payload = decode_access_token(token)
        email = payload.get("sub")
    except Exception:
        raise HTTPException(status_code=401, detail="Token không hợp lệ hoặc đã hết hạn")

    user = db.query(models.User).filter(models.User.email == email).first()
    if user is None:
        raise HTTPException(status_code=401, detail="Không tìm thấy người dùng")
    if not user.is_active:
        raise HTTPException(status_code=403, detail="Tài khoản của bạn đã bị khóa")
    return user

def require_admin(current_user: models.User = Depends(get_current_user)):
    """Chỉ cho đi tiếp nếu user này có role = admin"""
    if current_user.role != "admin":
        raise HTTPException(status_code=403, detail="Chỉ admin mới được thực hiện thao tác này")
    return current_user

optional_security = HTTPBearer(auto_error=False)

def get_optional_user(credentials: HTTPAuthorizationCredentials = Depends(optional_security), db: Session = Depends(get_db)):
    """Giống get_current_user, nhưng KHÔNG báo lỗi nếu chưa đăng nhập - trả về None thay vì chặn request"""
    if credentials is None:
        return None
    try:
        payload = decode_access_token(credentials.credentials)
        email = payload.get("sub")
    except Exception:
        return None
    return db.query(models.User).filter(models.User.email == email).first()