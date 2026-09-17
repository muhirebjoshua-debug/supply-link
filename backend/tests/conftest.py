"""Shared pytest fixtures for SupplyLink backend tests."""
import os
import requests
import pytest
from pathlib import Path
from dotenv import load_dotenv

# Load frontend env for BASE_URL
load_dotenv(Path("/app/frontend/.env"))

BASE_URL = os.environ.get("REACT_APP_BACKEND_URL", "").rstrip("/")
if not BASE_URL:
    raise RuntimeError("REACT_APP_BACKEND_URL not configured")


@pytest.fixture(scope="session")
def base_url():
    return BASE_URL


def _client():
    s = requests.Session()
    s.headers.update({"Content-Type": "application/json"})
    return s


def _login(email: str, password: str):
    s = _client()
    r = s.post(f"{BASE_URL}/api/auth/login", json={"email": email, "password": password}, timeout=30)
    if r.status_code != 200:
        pytest.skip(f"Login failed for {email}: {r.status_code} {r.text}")
    data = r.json()["data"]
    token = data["access_token"]
    s.headers.update({"Authorization": f"Bearer {token}"})
    return s, data


@pytest.fixture(scope="session")
def admin_session():
    s, user = _login("admin@supplylink.rw", "Admin@123")
    return {"session": s, "user": user}


@pytest.fixture(scope="session")
def buyer_session():
    s, user = _login("buyer@supplylink.rw", "Buyer@123")
    return {"session": s, "user": user}


@pytest.fixture(scope="session")
def supplier_session():
    s, user = _login("akagera@supplylink.rw", "Supplier@123")
    return {"session": s, "user": user}


@pytest.fixture(scope="session")
def anon_client():
    return _client()
