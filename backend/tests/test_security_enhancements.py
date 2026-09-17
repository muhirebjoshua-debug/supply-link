"""Tests for NEW security enhancements:
1) Brute-force lockout on /api/auth/login
2) Password reset flow (/auth/forgot-password + /auth/reset-password)
3) Message validation (recipient existence, empty content, self-messaging)
"""
import os
import re
import uuid
import time
import subprocess
from datetime import datetime, timezone, timedelta

import pytest
import requests

BASE_URL = os.environ.get("REACT_APP_BACKEND_URL", "").rstrip("/")
BACKEND_LOG = "/var/log/supervisor/backend.err.log"


# ---------------- helpers ----------------
def _register(email, password="Test@1234", name="Throwaway User", role="buyer"):
    r = requests.post(f"{BASE_URL}/api/auth/register", json={
        "email": email, "password": password, "name": name, "role": role,
        "phone": "0788000099",
    }, timeout=30)
    assert r.status_code == 200, r.text
    return r.json()["data"]


def _login(email, password):
    r = requests.post(f"{BASE_URL}/api/auth/login",
                      json={"email": email, "password": password}, timeout=30)
    return r


def _fresh_email(prefix="bf"):
    return f"TEST_{prefix}_{uuid.uuid4().hex[:8]}@example.com"


def _tail_log(lines=400):
    try:
        out = subprocess.check_output(["tail", "-n", str(lines), BACKEND_LOG], timeout=5)
        return out.decode("utf-8", errors="ignore")
    except Exception:
        return ""


# ---------------- 1. Brute-Force Lockout ----------------
class TestBruteForceLockout:
    def test_five_failures_then_sixth_locks(self):
        email = _fresh_email("bf1")
        _register(email, "Correct@1234")

        # 5 consecutive wrong attempts -> all 401
        for i in range(5):
            r = _login(email, "WrongPass!!")
            assert r.status_code == 401, f"attempt {i+1}: {r.status_code} {r.text}"

        # 6th attempt -> 429 lockout
        r6 = _login(email, "WrongPass!!")
        assert r6.status_code == 429, f"expected 429 got {r6.status_code}: {r6.text}"
        body = r6.json()
        detail = body.get("detail", "")
        assert "Too many failed attempts" in detail, detail
        # message should mention minutes remaining
        assert re.search(r"\d+\s*minute", detail), detail

        # Even correct password is rejected while locked
        r_correct = _login(email, "Correct@1234")
        assert r_correct.status_code == 429, f"correct creds during lockout should 429, got {r_correct.status_code}"

    def test_successful_login_clears_attempt_counter(self):
        email = _fresh_email("bf2")
        _register(email, "Good@1234")

        # 4 failed attempts (below threshold)
        for _ in range(4):
            assert _login(email, "Bad!!").status_code == 401

        # Successful login clears counter
        r_ok = _login(email, "Good@1234")
        assert r_ok.status_code == 200, r_ok.text

        # Now another 4 wrong attempts should NOT lock (counter reset)
        for _ in range(4):
            assert _login(email, "Bad!!").status_code == 401

        # 5th wrong attempt: should be 401 (since reset, 5th triggers lockout on NEXT);
        # per server logic, count goes 1..5 then locks and zeroes counter. So 5th still returns 401
        # but sets locked_until. The 6th request will be the 429.
        r5 = _login(email, "Bad!!")
        assert r5.status_code == 401

        r6 = _login(email, "Bad!!")
        assert r6.status_code == 429

    def test_lockout_scoped_per_email_same_ip(self):
        email_a = _fresh_email("scopeA")
        email_b = _fresh_email("scopeB")
        _register(email_a, "A@123456")
        _register(email_b, "B@123456")

        # Lock email A
        for _ in range(5):
            _login(email_a, "wrong")
        rA_locked = _login(email_a, "wrong")
        assert rA_locked.status_code == 429

        # Email B from same IP must still work normally
        rB_ok = _login(email_b, "B@123456")
        assert rB_ok.status_code == 200, rB_ok.text


# ---------------- 2. Password Reset Flow ----------------
class TestForgotPassword:
    def test_forgot_password_returns_200_for_existing_email(self):
        r = requests.post(f"{BASE_URL}/api/auth/forgot-password",
                          json={"email": "buyer@supplylink.rw"}, timeout=30)
        assert r.status_code == 200, r.text
        body = r.json()
        assert body["success"] is True
        # generic message (no enumeration)
        msg = (body.get("data") or {}).get("message", "") + body.get("message", "")
        assert "if that email exists" in msg.lower() or "reset link" in msg.lower(), body

    def test_forgot_password_returns_200_for_nonexistent_email(self):
        r = requests.post(f"{BASE_URL}/api/auth/forgot-password",
                          json={"email": f"nobody_{uuid.uuid4().hex[:6]}@example.com"}, timeout=30)
        assert r.status_code == 200, r.text

    def test_forgot_password_logs_token_only_for_real_user(self):
        unique_fake = f"ghost_{uuid.uuid4().hex[:8]}@example.com"
        # Trigger for real user (buyer)
        requests.post(f"{BASE_URL}/api/auth/forgot-password",
                      json={"email": "buyer@supplylink.rw"}, timeout=30)
        # Trigger for ghost
        requests.post(f"{BASE_URL}/api/auth/forgot-password",
                      json={"email": unique_fake}, timeout=30)
        time.sleep(0.5)
        log = _tail_log(800)
        assert "Password reset token for buyer@supplylink.rw" in log, \
            "Expected log entry for real user not found"
        assert f"Password reset token for {unique_fake}" not in log, \
            "Should NOT log token for non-existent email (enumeration leak)"


class TestResetPassword:
    @pytest.fixture
    def new_user_with_token(self):
        """Register a throwaway user, call forgot-password, extract token from server log."""
        email = _fresh_email("rst")
        password = "Original@123"
        _register(email, password)

        r = requests.post(f"{BASE_URL}/api/auth/forgot-password",
                          json={"email": email}, timeout=30)
        assert r.status_code == 200

        # Allow log flush
        time.sleep(0.8)
        log = _tail_log(1500)
        # server lowercases email in forgot_password
        m = re.search(rf"Password reset token for {re.escape(email.lower())}:\s*([A-Za-z0-9_\-]+)", log)
        if not m:
            pytest.skip(f"Could not locate reset token in backend log for {email}")
        token = m.group(1)
        return {"email": email, "old_password": password, "token": token}

    def test_reset_password_success(self, new_user_with_token):
        email = new_user_with_token["email"]
        token = new_user_with_token["token"]
        new_pw = "Rotated@9876"

        r = requests.post(f"{BASE_URL}/api/auth/reset-password",
                          json={"token": token, "password": new_pw}, timeout=30)
        assert r.status_code == 200, r.text
        body = r.json()
        assert body["success"] is True
        assert "reset" in (body.get("message", "").lower())

        # Old password no longer works
        r_old = _login(email, new_user_with_token["old_password"])
        assert r_old.status_code == 401

        # New password works
        r_new = _login(email, new_pw)
        assert r_new.status_code == 200, r_new.text

    def test_reset_password_token_cannot_be_reused(self, new_user_with_token):
        token = new_user_with_token["token"]
        # First use
        r1 = requests.post(f"{BASE_URL}/api/auth/reset-password",
                           json={"token": token, "password": "FirstUse@123"}, timeout=30)
        assert r1.status_code == 200, r1.text
        # Second use must fail
        r2 = requests.post(f"{BASE_URL}/api/auth/reset-password",
                           json={"token": token, "password": "SecondUse@123"}, timeout=30)
        assert r2.status_code == 400, r2.text
        assert "invalid" in r2.json()["detail"].lower() or "used" in r2.json()["detail"].lower()

    def test_reset_password_invalid_token_rejected(self):
        r = requests.post(f"{BASE_URL}/api/auth/reset-password",
                          json={"token": f"bogus-token-{uuid.uuid4().hex}", "password": "Whatever@123"},
                          timeout=30)
        assert r.status_code == 400, r.text
        assert "invalid" in r.json()["detail"].lower()


# ---------------- 3. Messages validation ----------------
@pytest.fixture(scope="module")
def buyer_ctx():
    r = _login("buyer@supplylink.rw", "Buyer@123")
    if r.status_code != 200:
        pytest.skip(f"Buyer login failed: {r.status_code} {r.text}")
    d = r.json()["data"]
    return {"token": d["access_token"], "id": d["id"]}


@pytest.fixture(scope="module")
def supplier_ctx():
    r = _login("akagera@supplylink.rw", "Supplier@123")
    if r.status_code != 200:
        pytest.skip(f"Supplier login failed: {r.status_code} {r.text}")
    d = r.json()["data"]
    return {"token": d["access_token"], "id": d["id"]}


class TestMessageValidation:
    def test_valid_message_to_supplier_200(self, buyer_ctx, supplier_ctx):
        r = requests.post(f"{BASE_URL}/api/messages",
                          headers={"Authorization": f"Bearer {buyer_ctx['token']}"},
                          json={"recipient_id": supplier_ctx["id"], "content": "TEST hello supplier"},
                          timeout=30)
        assert r.status_code == 200, r.text
        body = r.json()
        assert body["success"] is True
        assert body["data"]["recipient_id"] == supplier_ctx["id"]
        assert body["data"]["content"] == "TEST hello supplier"

    def test_recipient_not_found_returns_404(self, buyer_ctx):
        bogus = f"does-not-exist-{uuid.uuid4().hex}"
        r = requests.post(f"{BASE_URL}/api/messages",
                          headers={"Authorization": f"Bearer {buyer_ctx['token']}"},
                          json={"recipient_id": bogus, "content": "TEST bogus"},
                          timeout=30)
        assert r.status_code == 404, r.text
        assert "recipient" in r.json()["detail"].lower()

    def test_empty_content_rejected_400(self, buyer_ctx, supplier_ctx):
        r = requests.post(f"{BASE_URL}/api/messages",
                          headers={"Authorization": f"Bearer {buyer_ctx['token']}"},
                          json={"recipient_id": supplier_ctx["id"], "content": ""},
                          timeout=30)
        assert r.status_code == 400, r.text

    def test_whitespace_only_content_rejected_400(self, buyer_ctx, supplier_ctx):
        r = requests.post(f"{BASE_URL}/api/messages",
                          headers={"Authorization": f"Bearer {buyer_ctx['token']}"},
                          json={"recipient_id": supplier_ctx["id"], "content": "   \n\t "},
                          timeout=30)
        assert r.status_code == 400, r.text

    def test_self_messaging_rejected_400(self, buyer_ctx):
        r = requests.post(f"{BASE_URL}/api/messages",
                          headers={"Authorization": f"Bearer {buyer_ctx['token']}"},
                          json={"recipient_id": buyer_ctx["id"], "content": "TEST self"},
                          timeout=30)
        assert r.status_code == 400, r.text
        assert "yourself" in r.json()["detail"].lower() or "self" in r.json()["detail"].lower()
