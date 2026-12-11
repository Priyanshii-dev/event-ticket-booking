"""Unit tests for the password hashing helpers."""

from app.core.security import hash_password, verify_password


def test_hash_is_salted_and_never_the_plain_password():
    first, second = hash_password("Password123"), hash_password("Password123")

    assert first != second
    assert "Password123" not in first


def test_verify_accepts_the_right_password_only():
    stored = hash_password("Password123")

    assert verify_password("Password123", stored)
    assert not verify_password("password123", stored)


def test_verify_rejects_malformed_hashes_instead_of_raising():
    assert not verify_password("Password123", "not-a-hash")
    assert not verify_password("Password123", "bcrypt$1$2$3$4$5")
