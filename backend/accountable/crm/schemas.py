"""Request and response models for the CRM API (like DTOs with DataAnnotations in .NET)."""

from datetime import date, datetime
from typing import Annotated, Literal

from pydantic import (
    AfterValidator,
    BaseModel,
    BeforeValidator,
    ConfigDict,
    Field,
    StringConstraints,
    ValidationInfo,
    field_validator,
)

from accountable.crm.rules import ActivityType, ContactStatus, Stage


def _blank_to_none(v):
    if isinstance(v, str) and not v.strip():
        return None
    return v


RequiredText = Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=200)]
LongRequiredText = Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=4000)]
OptionalText = Annotated[
    Annotated[str, StringConstraints(strip_whitespace=True, max_length=300)] | None, BeforeValidator(_blank_to_none)
]
OptionalLongText = Annotated[
    Annotated[str, StringConstraints(strip_whitespace=True, max_length=4000)] | None, BeforeValidator(_blank_to_none)
]
OptionalEmail = Annotated[
    Annotated[str, StringConstraints(strip_whitespace=True, max_length=300, pattern=r"^[^@\s]+@[^@\s]+\.[^@\s]+$")]
    | None,
    BeforeValidator(_blank_to_none),
]


def _whole_cents(v: float) -> float:
    """Money is whole cents (R2), so 10.55 is fine and 10.555 is refused rather than rounded quietly.
    Float noise is allowed: 0.1 + 0.2 (0.30000000000000004) still counts as 30 cents."""
    if abs(v * 100 - round(v * 100)) > 1e-6:
        raise ValueError("Use whole cents (at most 2 decimal places)")
    return v


Money = Annotated[float, Field(ge=0, le=1_000_000_000), AfterValidator(_whole_cents)]
Probability = Annotated[int, Field(ge=0, le=100)]


class Strict(BaseModel):
    model_config = ConfigDict(extra="forbid")


# ---------- organizations ----------


class OrganizationIn(Strict):
    name: RequiredText
    website: OptionalText = None
    industry: OptionalText = None
    notes: OptionalLongText = None


class OrganizationOut(BaseModel):
    id: int
    name: str
    website: str | None
    industry: str | None
    notes: str | None
    contact_count: int
    open_deal_count: int
    open_value: float
    created_at: datetime
    updated_at: datetime


class OrganizationRef(BaseModel):
    id: int
    name: str


# ---------- contacts ----------


class ContactIn(Strict):
    name: RequiredText
    email: OptionalEmail = None
    phone: OptionalText = None
    job_title: OptionalText = None
    organization_id: int | None = None
    status: ContactStatus


class ContactOut(BaseModel):
    id: int
    name: str
    email: str | None
    phone: str | None
    job_title: str | None
    organization_id: int | None
    organization_name: str | None
    status: ContactStatus
    created_at: datetime
    updated_at: datetime


# ---------- deals ----------


class DealIn(Strict):
    """Create a deal. Leave out probability to take the stage's default (R2.1)."""

    name: RequiredText
    organization_id: int | None = None
    contact_id: int | None = None
    stage: Stage
    value: Money
    probability: Probability | None = None
    close_date: date | None = None


class DealUpdate(Strict):
    """Replace a deal. Leave out probability or close_date to let the stage rules fill them (R2.2, concern 12)."""

    name: RequiredText
    organization_id: int | None = None
    contact_id: int | None = None
    stage: Stage
    value: Money
    probability: Probability | None = None
    close_date: date | None = None


class DealMove(Strict):
    stage: Stage
    index: Annotated[int, Field(ge=0)]


class DealOut(BaseModel):
    id: int
    name: str
    organization_id: int | None
    organization_name: str | None
    contact_id: int | None
    contact_name: str | None
    stage: Stage
    value: float
    probability: int
    close_date: date | None
    position: int
    expected_revenue: float
    is_late: bool
    created_at: datetime
    updated_at: datetime


# ---------- activities and timeline ----------


class ActivityIn(Strict):
    type: ActivityType
    deal_id: int | None = None
    contact_id: Annotated[int | None, Field(validate_default=True)] = None
    description: LongRequiredText
    occurred_at: datetime
    follow_up_date: date | None = None
    done: bool = False

    @field_validator("contact_id")
    @classmethod
    def _needs_a_link(cls, v: int | None, info: ValidationInfo) -> int | None:
        if v is None and info.data.get("deal_id") is None:
            raise ValueError("Choose a contact or a deal")
        return v


class ActivityDone(Strict):
    done: bool


class ActivityOut(BaseModel):
    id: int
    type: ActivityType
    contact_id: int | None
    contact_name: str | None
    deal_id: int | None
    deal_name: str | None
    description: str
    occurred_at: datetime
    follow_up_date: date | None
    done: bool
    created_at: datetime
    updated_at: datetime


class TimelineItem(BaseModel):
    """An activity or a stage event. Stage events have kind "stage" and can't be edited."""

    kind: Literal["activity", "stage"]
    id: int
    type: Literal["note", "call", "email", "stage"]
    description: str
    occurred_at: datetime
    contact_id: int | None
    contact_name: str | None
    deal_id: int | None
    deal_name: str | None
    follow_up_date: date | None = None
    done: bool = False
    from_stage: Stage | None = None
    to_stage: Stage | None = None


# ---------- record pages ----------


class OrganizationDetail(OrganizationOut):
    contacts: list[ContactOut]
    deals: list[DealOut]


class ContactDetail(ContactOut):
    organization: OrganizationRef | None
    deals: list[DealOut]
    timeline: list[TimelineItem]


class DealDetail(DealOut):
    timeline: list[TimelineItem]


# ---------- delete impact (R2.9) ----------


class OrganizationDeleteImpact(BaseModel):
    contacts_kept: int
    deals_kept: int


class ContactDeleteImpact(BaseModel):
    deals_kept: int
    activities_deleted: int
    activities_kept: int


class DealDeleteImpact(BaseModel):
    stage_events_deleted: int
    activities_deleted: int
    activities_kept: int


# ---------- dashboard (R6) ----------


class Tiles(BaseModel):
    open_value: float
    open_count: int
    expected_revenue: float
    late_count: int
    won_this_month: float
    won_last_month: float
    won_change_pct: float | None
    overdue_count: int
    oldest_overdue_days: int | None


class MonthPoint(BaseModel):
    month: str  # "2026-06"
    label: str  # "Jun"
    revenue_won: float
    won_count: int
    lost_count: int


class StageShare(BaseModel):
    stage: Stage
    count: int
    value: float
    expected: float
    share_pct: float


class FunnelStep(BaseModel):
    stage: Stage
    value: float
    carried_pct: float | None  # share of the previous step that reached this one


class IndustrySlice(BaseModel):
    name: str
    value: float
    share_pct: float


class IndustryPie(BaseModel):
    total: float
    slices: list[IndustrySlice]


class FollowUp(BaseModel):
    id: int
    type: ActivityType
    description: str
    follow_up_date: date
    contact_id: int | None
    contact_name: str | None
    deal_id: int | None
    deal_name: str | None
    overdue: bool
    days_overdue: int
    due_soon: bool


class Dashboard(BaseModel):
    today: date
    tiles: Tiles
    months: list[MonthPoint]
    stages: list[StageShare]
    funnel: list[FunnelStep]
    industries: IndustryPie
    follow_ups: list[FollowUp]
    recent: list[TimelineItem]
