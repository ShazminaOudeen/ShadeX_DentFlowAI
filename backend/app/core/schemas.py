from typing import Literal
from pydantic import BaseModel, Field, field_validator

LanguageCode = Literal["en", "si", "ta"]
PatientStatus = Literal["waiting", "in_chair", "completed"]
FollowUpStatus = Literal["advised", "scheduled", "completed"]
VisitStage = Literal[1, 2, 3]

VALID_FDI_TEETH: frozenset[int] = frozenset(
    list(range(11, 19))
    + list(range(21, 29))
    + list(range(31, 39))
    + list(range(41, 49))
)


class PatientCreate(BaseModel):
    full_name: str = Field(..., min_length=1, max_length=120, examples=["Dineth Silva"])
    phone: str | None = Field(default=None, max_length=30, examples=["94770000199"])
    preferred_lang: LanguageCode = "en"
    allergy_note: str | None = Field(default=None, max_length=200, examples=["Penicillin"])
    chair_id: str = Field(default="Chair 01", max_length=40)


class PatientStatusUpdate(BaseModel):
    status: PatientStatus


class PatientOut(BaseModel):
    id: str
    full_name: str
    phone: str | None = None
    preferred_lang: LanguageCode
    allergy_note: str | None = None
    status: PatientStatus
    chair_id: str
    created_at: str
    has_quote: bool = False


class FeeScheduleItem(BaseModel):
    code: str = Field(..., min_length=1, max_length=12, examples=["RCT"])
    name_en: str = Field(..., min_length=1, max_length=120)
    name_si: str = Field(..., min_length=1, max_length=160)
    name_ta: str = Field(..., min_length=1, max_length=160)
    default_fee_lkr: int = Field(..., ge=0)
    default_visit_stage: VisitStage = 1


class ToothFindingParsed(BaseModel):
    tooth_fdi: int = Field(..., examples=[16])
    surface: str = Field(default="full", examples=["distal"])
    condition: str = Field(default="clinical finding", examples=["deep caries"])
    procedure_code: str = Field(..., examples=["RCT"])
    fee_lkr: int = Field(..., ge=0, examples=[18000])
    visit_stage: VisitStage = 1
    confidence: float = Field(..., ge=0.0, le=1.0, examples=[0.94])

    @field_validator("tooth_fdi")
    @classmethod
    def validate_fdi(cls, value: int) -> int:
        if value not in VALID_FDI_TEETH:
            raise ValueError(f"Invalid FDI tooth number: {value}. Must be in 11-18, 21-28, 31-38, 41-48.")
        return value


class VoiceParseRequest(BaseModel):
    patient_id: str = Field(default="p_001", max_length=64)
    transcript: str = Field(
        ...,
        min_length=1,
        max_length=4000,
        examples=[
            "Upper right 6 deep distal caries, advise RCT and zirconia crown. Lower left 7 mild calculus, schedule scaling."
        ],
    )


class VoiceParseResponse(BaseModel):
    engine: Literal["gemini-flash", "groq-llm", "regex-fallback"]
    low_confidence: bool
    transcript: str = ""
    message: str | None = None
    findings: list[ToothFindingParsed] = Field(default_factory=list)


class SampleVoiceClip(BaseModel):
    id: str
    title: str
    description: str
    expected_low_confidence: bool
    transcript: str
    transcripts: dict[LanguageCode, str] = Field(default_factory=dict)
    audio_urls: dict[LanguageCode, str] = Field(default_factory=dict)


class QuoteItemIn(BaseModel):
    id: str | None = None
    tooth_fdi: int
    surface: str = "full"
    condition: str = "clinical finding"
    procedure_code: str
    fee_lkr: int = Field(..., ge=0)
    visit_stage: VisitStage = 1
    confidence: float = Field(default=1.0, ge=0.0, le=1.0)
    confirmed: bool = True

    @field_validator("tooth_fdi")
    @classmethod
    def validate_fdi(cls, value: int) -> int:
        if value not in VALID_FDI_TEETH:
            raise ValueError(f"Invalid FDI tooth number: {value}. Must be in 11-18, 21-28, 31-38, 41-48.")
        return value


class QuoteCreate(BaseModel):
    patient_id: str
    total_lkr: int = Field(..., ge=0)
    adjustment_lkr: int = 0
    installment_split: bool = True
    visit1_lkr: int = Field(..., ge=0)
    visit2_lkr: int = Field(..., ge=0)
    visit3_lkr: int = Field(..., ge=0)
    is_locked: bool = True
    elapsed_seconds: int | None = Field(default=None, ge=0)
    items: list[QuoteItemIn] = Field(default_factory=list)


class QuoteOut(BaseModel):
    id: str
    patient_id: str
    total_lkr: int
    adjustment_lkr: int
    installment_split: bool
    visit1_lkr: int
    visit2_lkr: int
    visit3_lkr: int
    is_locked: bool
    approved_at: str | None = None


class ToothFindingOut(BaseModel):
    id: str
    consultation_id: str
    tooth_fdi: int
    surface: str
    condition: str
    procedure_code: str
    fee_lkr: int
    visit_stage: VisitStage
    confidence: float
    confirmed: bool


class QuoteContextOut(BaseModel):
    patient: PatientOut
    quote: QuoteOut | None = None
    findings: list[ToothFindingOut] = Field(default_factory=list)
    elapsed_seconds: int = 0


class FollowUpUpdate(BaseModel):
    status: FollowUpStatus | None = None
    next_visit_label: str | None = Field(default=None, max_length=200)
    last_reminded_at: str | None = Field(default=None, max_length=64)
    mark_reminded: bool = False


class FollowUpOut(BaseModel):
    id: str
    patient_id: str
    quote_id: str
    status: FollowUpStatus
    next_visit_label: str
    last_reminded_at: str | None = None
    # Enriched fields for Screen 5 (/follow-up) UI
    patient_name: str | None = None
    patient_phone: str | None = None
    preferred_lang: LanguageCode | None = None
    allergy_note: str | None = None
    chair_id: str | None = None
    total_lkr: int = 0
    visit1_lkr: int = 0
    visit2_lkr: int = 0
    visit3_lkr: int = 0
    installment_split: bool = False
    is_multi_visit: bool = False
    procedure_summary: str = ""
    elapsed_seconds: int | None = None


class FollowUpStatusCounts(BaseModel):
    all: int = 0
    advised: int = 0
    scheduled: int = 0
    completed: int = 0


class FollowUpSummaryOut(BaseModel):
    active_multi_visit_plans: int = 0
    active_total_plans: int = 0
    avg_charting_seconds: float | None = None
    baseline_manual_seconds: int = 120
    avg_time_saved_seconds: float | None = None
    multi_visit_lkr_pipeline: int = 0
    remaining_visits_lkr: int = 0
    counts: FollowUpStatusCounts = Field(default_factory=FollowUpStatusCounts)


class ConsultationHistoryItem(BaseModel):
    id: str
    patient_id: str
    raw_transcript: str = ""
    elapsed_seconds: int = 0
    created_at: str
    findings: list[ToothFindingOut] = Field(default_factory=list)


class PatientHistoryOut(BaseModel):
    patient: PatientOut
    consultations: list[ConsultationHistoryItem] = Field(default_factory=list)
    quotes: list[QuoteOut] = Field(default_factory=list)
    follow_ups: list[FollowUpOut] = Field(default_factory=list)
