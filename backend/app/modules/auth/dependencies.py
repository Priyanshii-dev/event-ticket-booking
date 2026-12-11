"""Auth dependencies: the service, the logged-in user and the admin guard."""

from __future__ import annotations

from typing import Annotated

from fastapi import Depends
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer

from app.core.dependencies import DbSession, SettingsDep
from app.core.errors import ForbiddenError, UnauthorizedError
from app.core.security import decode_access_token
from app.modules.auth.models import Role, User
from app.modules.auth.service import AuthService

_bearer = HTTPBearer(auto_error=False)


def get_auth_service(db: DbSession, settings: SettingsDep) -> AuthService:
    return AuthService(db, settings)


def get_current_user(
    credentials: Annotated[HTTPAuthorizationCredentials | None, Depends(_bearer)],
    db: DbSession,
    settings: SettingsDep,
) -> User:
    user_id = decode_access_token(credentials.credentials, settings) if credentials else None
    user = db.get(User, user_id) if user_id is not None else None
    if user is None:
        raise UnauthorizedError("Authentication required. Please log in again.")
    return user


def require_admin(user: Annotated[User, Depends(get_current_user)]) -> User:
    if user.role != Role.ADMIN:
        raise ForbiddenError("Only administrators can do this.")
    return user


AuthServiceDep = Annotated[AuthService, Depends(get_auth_service)]
CurrentUser = Annotated[User, Depends(get_current_user)]
AdminUser = Annotated[User, Depends(require_admin)]
