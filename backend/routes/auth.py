from fastapi import APIRouter, HTTPException, Depends, Request
from sqlalchemy.orm import Session
from sqlalchemy import select
from models.user import User
from schemas.user import SchemaRegister, SchemaUserResponse
from database import get_db
from login_limit import check_login, clear_login, client_address
from passlib.context import CryptContext
from jose import jwt, JWTError
from dotenv import load_dotenv
import os
from fastapi.security import OAuth2PasswordBearer, OAuth2PasswordRequestForm
from datetime import datetime, timedelta, timezone

load_dotenv()
router = APIRouter()

SECRET_KEY = os.getenv("SECRET_KEY")
ALGORITHM = os.getenv("ALGORITHM")
TOKEN_EXPIRE_DAYS = 7
PASSWORD_MIN_LENGTH = 8

pwd_context = CryptContext(schemes=['bcrypt'])
oauth2_scheme = OAuth2PasswordBearer(tokenUrl="/auth/login")

# conferida quando o usuário não existe, para a resposta demorar o mesmo que com um usuário de verdade
FAKE_HASH = pwd_context.hash("nenhum usuario usa esta senha")

def verify_password(password: str, db_user: User | None) -> bool:
    try:
        matches = pwd_context.verify(password, db_user.pass_hash if db_user else FAKE_HASH)
    except ValueError:  # senha que o bcrypt não aceita, como uma gigante
        return False
    return matches and db_user is not None

def get_current_user(token: str = Depends(oauth2_scheme), db: Session = Depends(get_db)):
    try:
        payload = jwt.decode(token, SECRET_KEY, algorithms=[ALGORITHM])
    except JWTError:
        raise HTTPException(status_code=401, detail="invalid token")
    user_id = payload.get("user_id")
    query = select(User).where(User.user_id==user_id)
    db_user = db.execute(query).scalars().first()
    if not db_user:
        raise HTTPException(status_code=401, detail="id not found")
    return db_user

@router.get("/")
def auth_home():
    return {"message": "auth_home successful"}

@router.post("/auth/register")
def create_user(user: SchemaRegister, db: Session = Depends(get_db), _=Depends(get_current_user)):
    if len(user.password) < PASSWORD_MIN_LENGTH:
        raise HTTPException(status_code=400, detail=f"A senha deve ter no mínimo {PASSWORD_MIN_LENGTH} caracteres.")
    query = select(User).where(User.username==user.username)
    db_user = db.execute(query).scalars().first()
    if db_user:
        raise HTTPException(status_code=409, detail="username exists")
    hash_created = pwd_context.hash(user.password)
    post_user = User(
        username = user.username,
        pass_hash = hash_created
    )
    db.add(post_user)
    db.commit()
    return {"message": "successful create_user"}

@router.post("/auth/login")
def acess_user(request: Request, user: OAuth2PasswordRequestForm = Depends(), db: Session = Depends(get_db)):
    if len(user.username) > 254 or "\0" in user.username:  # nenhum usuário é assim; não vira chave na contagem
        raise HTTPException(status_code=401, detail="Usuário ou senha incorretos.")
    address = client_address(request)
    check_login(user.username, address)
    query = select(User).where(User.username==user.username)
    db_user = db.execute(query).scalars().first()
    if not verify_password(user.password, db_user):
        raise HTTPException(status_code=401, detail="Usuário ou senha incorretos.")
    clear_login(user.username, address)
    payload = {
        "user_id": db_user.user_id,
        "username": db_user.username,
        "exp": datetime.now(timezone.utc) + timedelta(days=TOKEN_EXPIRE_DAYS)
    }
    token = jwt.encode(payload, SECRET_KEY, ALGORITHM)
    return {"access_token": token, "token_type": "bearer"}