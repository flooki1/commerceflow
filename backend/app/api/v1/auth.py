from datetime import datetime, timezone, timedelta
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, or_
import uuid

from app.core.database import get_db
from app.core.security import (
    verify_password, get_password_hash,
    create_access_token, create_refresh_token, decode_token
)
from app.models.user import User
from app.models.workspace import Workspace, TeamMember
from app.schemas.auth import (
    RegisterRequest, LoginRequest, TokenResponse,
    RefreshRequest, MeResponse, UserOut, WorkspaceOut,
    SendOtpRequest, SendOtpResponse, VerifyOtpRequest, VerifyOtpResponse,
    GoogleAuthRequest
)
from app.services.activity_service import ActivityService
from app.services.otp_service import OTPService, normalize_iranian_phone

router = APIRouter(prefix="/auth", tags=["auth"])


def _slugify(text: str) -> str:
    import re
    s = re.sub(r"[^\w\s-]", "", text.lower())
    s = re.sub(r"[-\s]+", "-", s)
    return s.strip("-")[:50]


@router.post("/otp/send", response_model=SendOtpResponse)
async def send_otp(body: SendOtpRequest):
    """Sends a 5-digit verification code to the Iranian mobile number."""
    success, message, dev_code, wait_seconds = OTPService.send_otp(body.phone)
    if not success:
        raise HTTPException(status_code=400, detail=message)
    return SendOtpResponse(
        status="ok",
        message=message,
        dev_code=dev_code,
        wait_seconds=wait_seconds,
    )


@router.post("/otp/verify", response_model=VerifyOtpResponse)
async def verify_otp(body: VerifyOtpRequest, db: AsyncSession = Depends(get_db)):
    """Verifies the OTP code. Logs in existing user, or prompts/creates new store workspace."""
    phone = normalize_iranian_phone(body.phone)
    if not phone:
        raise HTTPException(status_code=400, detail="شماره موبایل وارد شده نامعتبر است.")

    valid, message = OTPService.verify_otp(phone, body.code)
    if not valid:
        raise HTTPException(status_code=400, detail=message)

    # Check if user with this phone exists
    result = await db.execute(select(User).where(User.phone == phone))
    user = result.scalar_one_or_none()

    if user:
        if not user.is_active:
            raise HTTPException(status_code=403, detail="حساب کاربری غیرفعال است.")
        user.last_login = datetime.now(timezone.utc)
        db.add(user)
        await db.commit()

        return VerifyOtpResponse(
            access_token=create_access_token(user.id),
            refresh_token=create_refresh_token(user.id),
            need_profile=False,
            is_new_user=False,
            message="خوش آمدید! ورود با موفقیت انجام شد.",
        )

    # User does not exist yet (First time phone login -> registration)
    if not body.workspace_name or not body.full_name:
        return VerifyOtpResponse(
            need_profile=True,
            is_new_user=True,
            message="شماره شما تایید شد. لطفاً نام خود و نام فروشگاهتان را وارد کنید.",
        )

    # Create new user with phone
    user = User(
        phone=phone,
        email=f"{phone}@commerceflow.local",
        password_hash=get_password_hash(str(uuid.uuid4())),
        full_name=body.full_name.strip(),
        is_active=True,
        is_verified=True,
        last_login=datetime.now(timezone.utc),
    )
    db.add(user)
    await db.flush()

    # Create workspace
    base_slug = _slugify(body.workspace_name) or f"shop-{phone[-4:]}"
    slug = base_slug
    for i in range(1, 100):
        r = await db.execute(select(Workspace).where(Workspace.slug == slug))
        if not r.scalar_one_or_none():
            break
        slug = f"{base_slug}-{i}"

    workspace = Workspace(
        name=body.workspace_name.strip(),
        slug=slug,
        owner_id=user.id,
        plan="free",
    )
    db.add(workspace)
    await db.flush()

    # Add as owner team member
    member = TeamMember(
        workspace_id=workspace.id,
        user_id=user.id,
        role="owner",
        is_active=True,
        joined_at=datetime.now(timezone.utc),
    )
    db.add(member)
    await db.flush()

    # Log activity
    await ActivityService.log(
        db=db,
        workspace_id=workspace.id,
        user_id=user.id,
        action="user_registered_sms",
        entity_type="user",
        entity_id=user.id,
        description=f"کاربر {user.full_name} با شماره {phone} ثبت‌نام کرد",
    )

    await db.commit()

    return VerifyOtpResponse(
        access_token=create_access_token(user.id),
        refresh_token=create_refresh_token(user.id),
        need_profile=False,
        is_new_user=True,
        message="فروشگاه شما با موفقیت ساخته شد!",
    )


def _parse_google_jwt(credential: str) -> dict:
    import base64
    import json
    try:
        parts = credential.split(".")
        if len(parts) >= 2:
            payload_b64 = parts[1]
            payload_b64 += "=" * ((4 - len(payload_b64) % 4) % 4)
            decoded_bytes = base64.urlsafe_b64decode(payload_b64.encode("utf-8"))
            return json.loads(decoded_bytes.decode("utf-8"))
    except Exception:
        pass
    return {}


@router.post("/google", response_model=VerifyOtpResponse)
async def google_auth(body: GoogleAuthRequest, db: AsyncSession = Depends(get_db)):
    """
    Handles Google OAuth login & signup.
    Supports Google Identity Services credential JWT or direct verified email payload.
    """
    google_data = {}
    if body.credential:
        google_data = _parse_google_jwt(body.credential)

    email = (google_data.get("email") or (str(body.email) if body.email else "")).strip().lower()
    if not email or "@" not in email:
        raise HTTPException(status_code=400, detail="ایمیل معتبر از حساب گوگل دریافت نشد.")

    full_name = (
        body.full_name
        or google_data.get("name")
        or google_data.get("given_name")
        or email.split("@")[0]
    ).strip()

    # Find existing user by email
    result = await db.execute(select(User).where(User.email == email))
    user = result.scalar_one_or_none()

    if user:
        if not user.is_active:
            raise HTTPException(status_code=403, detail="حساب کاربری شما غیرفعال شده است.")
        user.last_login = datetime.now(timezone.utc)
        if not user.is_verified:
            user.is_verified = True
        db.add(user)
        await db.commit()

        return VerifyOtpResponse(
            access_token=create_access_token(user.id),
            refresh_token=create_refresh_token(user.id),
            need_profile=False,
            is_new_user=False,
            message=f"خوش آمدید {user.full_name}! ورود با حساب گوگل با موفقیت انجام شد.",
        )

    # Register new user with Google account
    user = User(
        email=email,
        full_name=full_name,
        password_hash=get_password_hash(str(uuid.uuid4())),
        is_active=True,
        is_verified=True,
        last_login=datetime.now(timezone.utc),
    )
    db.add(user)
    await db.flush()

    workspace_title = body.workspace_name or f"فروشگاه {full_name}"
    base_slug = _slugify(workspace_title) or f"shop-{email.split('@')[0][:10]}"
    slug = base_slug
    for i in range(1, 100):
        r = await db.execute(select(Workspace).where(Workspace.slug == slug))
        if not r.scalar_one_or_none():
            break
        slug = f"{base_slug}-{i}"

    workspace = Workspace(
        name=workspace_title.strip(),
        slug=slug,
        owner_id=user.id,
        plan="free",
    )
    db.add(workspace)
    await db.flush()

    member = TeamMember(
        workspace_id=workspace.id,
        user_id=user.id,
        role="owner",
        is_active=True,
        joined_at=datetime.now(timezone.utc),
    )
    db.add(member)
    await db.flush()

    await ActivityService.log(
        db=db,
        workspace_id=workspace.id,
        user_id=user.id,
        action="user_registered_google",
        entity_type="user",
        entity_id=user.id,
        description=f"کاربر {user.full_name} با حساب گوگل ({email}) ثبت‌نام کرد",
    )

    await db.commit()

    return VerifyOtpResponse(
        access_token=create_access_token(user.id),
        refresh_token=create_refresh_token(user.id),
        need_profile=False,
        is_new_user=True,
        message=f"خوش آمدید {full_name}! فروشگاه شما با حساب گوگل ساخته شد.",
    )


@router.post("/register", response_model=TokenResponse, status_code=201)
async def register(body: RegisterRequest, db: AsyncSession = Depends(get_db)):
    ident = body.email.strip()
    norm_phone = normalize_iranian_phone(ident)

    if norm_phone:
        # Check phone unique
        r_phone = await db.execute(select(User).where(User.phone == norm_phone))
        if r_phone.scalar_one_or_none():
            raise HTTPException(status_code=400, detail="این شماره موبایل قبلاً ثبت شده است. لطفاً وارد شوید.")
        user_phone = norm_phone
        user_email = f"{norm_phone}@commerceflow.local"
    else:
        # Check email unique
        user_email = ident.lower()
        user_phone = None
        if "@" not in user_email:
            raise HTTPException(status_code=400, detail="لطفاً یک ایمیل یا شماره موبایل ۱۱ رقمی معتبر وارد نمایید.")
        r_email = await db.execute(select(User).where(User.email == user_email))
        if r_email.scalar_one_or_none():
            raise HTTPException(status_code=400, detail="این ایمیل قبلاً ثبت شده است. لطفاً وارد شوید.")

    # Create user
    user = User(
        email=user_email,
        phone=user_phone,
        password_hash=get_password_hash(body.password),
        full_name=body.full_name.strip(),
        is_active=True,
        is_verified=True,
        last_login=datetime.now(timezone.utc),
    )
    db.add(user)
    await db.flush()

    # Create workspace
    base_slug = _slugify(body.workspace_name) or "store"
    slug = base_slug
    # Ensure slug unique
    for i in range(1, 100):
        r = await db.execute(select(Workspace).where(Workspace.slug == slug))
        if not r.scalar_one_or_none():
            break
        slug = f"{base_slug}-{i}"

    workspace = Workspace(
        name=body.workspace_name.strip(),
        slug=slug,
        owner_id=user.id,
        plan="free",
    )
    db.add(workspace)
    await db.flush()

    # Add as owner team member
    member = TeamMember(
        workspace_id=workspace.id,
        user_id=user.id,
        role="owner",
        is_active=True,
        joined_at=datetime.now(timezone.utc),
    )
    db.add(member)
    await db.flush()

    # Log activity
    await ActivityService.log(
        db=db,
        workspace_id=workspace.id,
        user_id=user.id,
        action="user_registered",
        entity_type="user",
        entity_id=user.id,
        description=f"کاربر {user.full_name} ثبت‌نام کرد",
    )

    await db.commit()

    access_token = create_access_token(user.id)
    refresh_token = create_refresh_token(user.id)

    return TokenResponse(access_token=access_token, refresh_token=refresh_token)


@router.post("/login", response_model=TokenResponse)
async def login(body: LoginRequest, db: AsyncSession = Depends(get_db)):
    ident = body.email.strip()
    norm_phone = normalize_iranian_phone(ident)

    conditions = [
        User.email == ident.lower(),
        User.phone == ident,
    ]
    if norm_phone:
        conditions.extend([
            User.phone == norm_phone,
            User.email == f"{norm_phone}@commerceflow.local",
        ])

    result = await db.execute(select(User).where(or_(*conditions)))
    user = result.scalar_one_or_none()

    if not user:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="حساب کاربری با این مشخصات یافت نشد. لطفاً ابتدا ثبت‌نام فرمایید.",
        )

    if not user.password_hash or not verify_password(body.password, user.password_hash):
        if user.phone and user.email.endswith("@commerceflow.local"):
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="رمز عبور نادرست است یا حساب شما با پیامک یک‌بارمصرف ساخته شده است. لطفاً از تب «ورود با پیامک» وارد شوید.",
            )
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="ایمیل / شماره موبایل یا رمز عبور اشتباه است.",
        )

    if not user.is_active:
        raise HTTPException(status_code=403, detail="حساب کاربری غیرفعال است.")

    user.last_login = datetime.now(timezone.utc)
    db.add(user)
    await db.commit()

    return TokenResponse(
        access_token=create_access_token(user.id),
        refresh_token=create_refresh_token(user.id),
    )


@router.post("/refresh", response_model=TokenResponse)
async def refresh(body: RefreshRequest, db: AsyncSession = Depends(get_db)):
    payload = decode_token(body.refresh_token)
    if not payload or payload.get("type") != "refresh":
        raise HTTPException(status_code=401, detail="توکن نامعتبر است")

    user_id = payload.get("sub")
    result = await db.execute(select(User).where(User.id == user_id))
    user = result.scalar_one_or_none()

    if not user or not user.is_active:
        raise HTTPException(status_code=401, detail="کاربر یافت نشد")

    return TokenResponse(
        access_token=create_access_token(user.id),
        refresh_token=create_refresh_token(user.id),
    )


@router.get("/me", response_model=MeResponse)
async def me(db: AsyncSession = Depends(get_db), credentials=Depends(__import__("fastapi.security", fromlist=["HTTPBearer"]).HTTPBearer())):
    token = credentials.credentials
    payload = decode_token(token)
    if not payload:
        raise HTTPException(status_code=401, detail="Invalid token")

    result = await db.execute(select(User).where(User.id == payload.get("sub")))
    user = result.scalar_one_or_none()
    if not user:
        raise HTTPException(status_code=401, detail="User not found")

    result2 = await db.execute(select(TeamMember).where(TeamMember.user_id == user.id, TeamMember.is_active == True))
    member = result2.scalar_one_or_none()

    workspace_out = None
    if member:
        result3 = await db.execute(select(Workspace).where(Workspace.id == member.workspace_id))
        ws = result3.scalar_one_or_none()
        if ws:
            workspace_out = WorkspaceOut.model_validate(ws)

    return MeResponse(user=UserOut.model_validate(user), workspace=workspace_out)
