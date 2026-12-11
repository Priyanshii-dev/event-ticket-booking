"""Account registration and credential checks."""

from __future__ import annotations

from sqlalchemy import select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.core.config import Settings
from app.core.errors import ConflictError, UnauthorizedError
from app.core.security import create_access_token, hash_password, verify_password
from app.modules.auth.models import Role, User
from app.modules.auth.schemas import LoginRequest, RegisterRequest

# Verified against when the email is unknown, so "no such user" and "wrong password"
# take the same time and cannot be told apart.
_DUMMY_HASH = hash_password("timing-equaliser")


class AuthService:
    def __init__(self, db: Session, settings: Settings) -> None:
        self._db = db
        self._settings = settings

    def register(self, data: RegisterRequest, role: Role = Role.USER) -> User:
        email = data.email.lower()
        if self._find_by_email(email):
            raise ConflictError("An account with this email already exists.")

        user = User(
            name=data.name, email=email, password_hash=hash_password(data.password), role=role
        )
        self._db.add(user)
        try:
            self._db.commit()
        except IntegrityError:  # two simultaneous sign-ups with the same email
            self._db.rollback()
            raise ConflictError("An account with this email already exists.") from None
        return user

    def authenticate(self, data: LoginRequest) -> User:
        user = self._find_by_email(data.email.lower())
        stored_hash = user.password_hash if user else _DUMMY_HASH
        if not verify_password(data.password, stored_hash) or user is None:
            raise UnauthorizedError("Invalid email or password.")
        return user

    def issue_token(self, user: User) -> str:
        return create_access_token(user.id, self._settings)

    def _find_by_email(self, email: str) -> User | None:
        return self._db.scalar(select(User).where(User.email == email))
