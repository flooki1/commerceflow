from pydantic import BaseModel, EmailStr, field_validator
from typing import Optional
import re


class RegisterRequest(BaseModel):
    email: str  # Can be email or Iranian phone number
    password: str
    full_name: str
    workspace_name: str

    @field_validator("password")
    @classmethod
    def password_strength(cls, v: str) -> str:
        if len(v) < 6:
            raise ValueError("رمز عبور باید حداقل ۶ کاراکتر باشد")
        return v


class LoginRequest(BaseModel):
    email: str  # Can be email or Iranian phone number
    password: str


class SendOtpRequest(BaseModel):
    phone: str


class SendOtpResponse(BaseModel):
    status: str
    message: str
    dev_code: Optional[str] = None
    wait_seconds: int = 60


class VerifyOtpRequest(BaseModel):
    phone: str
    code: str
    full_name: Optional[str] = None
    workspace_name: Optional[str] = None


class GoogleAuthRequest(BaseModel):
    credential: Optional[str] = None
    email: Optional[EmailStr] = None
    full_name: Optional[str] = None
    workspace_name: Optional[str] = None
    avatar_url: Optional[str] = None


class VerifyOtpResponse(BaseModel):
    access_token: Optional[str] = None
    refresh_token: Optional[str] = None
    token_type: str = "bearer"
    need_profile: bool = False
    message: str = ""
    is_new_user: bool = False


class TokenResponse(BaseModel):
    access_token: str
    refresh_token: str
    token_type: str = "bearer"


class RefreshRequest(BaseModel):
    refresh_token: str


class UserOut(BaseModel):
    id: str
    email: Optional[str] = None
    phone: Optional[str] = None
    full_name: str
    is_active: bool
    is_superuser: bool

    model_config = {"from_attributes": True}


class WorkspaceOut(BaseModel):
    id: str
    name: str
    slug: str
    plan: str
    instagram_connected: bool

    model_config = {"from_attributes": True}


class MeResponse(BaseModel):
    user: UserOut
    workspace: Optional[WorkspaceOut] = None
