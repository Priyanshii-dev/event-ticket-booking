"""Authentication endpoints."""

from __future__ import annotations

from fastapi import APIRouter, status

from app.modules.auth.dependencies import AuthServiceDep, CurrentUser
from app.modules.auth.models import User
from app.modules.auth.schemas import LoginRequest, RegisterRequest, TokenOut, UserOut

router = APIRouter(prefix="/api/auth", tags=["auth"])


def _token_response(service: AuthServiceDep, user: User) -> TokenOut:
    return TokenOut(access_token=service.issue_token(user), user=UserOut.model_validate(user))


@router.post("/register", status_code=status.HTTP_201_CREATED)
def register(data: RegisterRequest, service: AuthServiceDep) -> TokenOut:
    return _token_response(service, service.register(data))


@router.post("/login")
def login(data: LoginRequest, service: AuthServiceDep) -> TokenOut:
    return _token_response(service, service.authenticate(data))


@router.get("/me")
def me(user: CurrentUser) -> UserOut:
    return UserOut.model_validate(user)
