"""HealthLink API: doctors, bookable slots and consultations (in-memory storage).

Run:  uvicorn main:app --reload --port 8000
Docs: http://localhost:8000/docs
"""

import warnings
from datetime import datetime, timedelta, timezone
from itertools import count
from typing import Literal

from fastapi import FastAPI, HTTPException, Query, Request
from fastapi.exceptions import RequestValidationError
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from pydantic import BaseModel, ConfigDict, Field, field_validator
from pydantic.alias_generators import to_camel

# FastAPI 0.115 re-applies Field() metadata on newer pydantic and triggers a harmless, noisy warning.
warnings.filterwarnings("ignore", message=r".*provided to the `Field\(\)` function, which has no effect.*")

# Clinic hours are in Malaysia time (UTC+8, no daylight saving).
CLINIC_TZ = timezone(timedelta(hours=8))
FIRST_HOUR, LAST_HOUR = 9, 22  # 9am to 10pm
SLOT_MINUTES = 30
SLOT_DAYS = 2
LEAD_MINUTES = 15  # earliest bookable slot is this far in the future
CONSULTATION_MINUTES = 30  # a scheduled consultation counts as completed after this
MAX_REASON_LENGTH = 500


class ApiModel(BaseModel):
    """Base model: JSON uses camelCase (matches the Angular frontend)."""

    model_config = ConfigDict(alias_generator=to_camel, populate_by_name=True)


class Doctor(ApiModel):
    id: str
    name: str
    specialty: str
    available_now: bool
    avatar_url: str | None = None


class BookingRequest(ApiModel):
    patient_id: str = Field(min_length=1)
    doctor_id: str = Field(min_length=1)
    type: Literal["chat", "video"]
    scheduled_at: datetime
    reason: str = Field(min_length=1, max_length=MAX_REASON_LENGTH)

    @field_validator("reason")
    @classmethod
    def reason_not_blank(cls, value: str) -> str:
        value = value.strip()
        if not value:
            raise ValueError("reason must not be blank")
        return value

    @field_validator("scheduled_at")
    @classmethod
    def require_timezone(cls, value: datetime) -> datetime:
        if value.tzinfo is None:
            raise ValueError("scheduledAt must include a timezone, e.g. 2026-09-10T15:30:00Z")
        return value.astimezone(timezone.utc)


class Consultation(ApiModel):
    id: str
    patient_id: str
    doctor_id: str
    doctor_name: str
    specialty: str
    type: Literal["chat", "video"]
    scheduled_at: datetime
    reason: str
    status: Literal["scheduled", "completed"]


DOCTORS = [
    Doctor(id="dr-sarah-lim", name="Dr. Sarah Lim", specialty="General Practitioner", available_now=True),
    Doctor(id="dr-aiman-rashid", name="Dr. Aiman Rashid", specialty="Family Medicine", available_now=True),
    Doctor(id="dr-priya-nair", name="Dr. Priya Nair", specialty="Internal Medicine", available_now=True),
]
DOCTORS_BY_ID = {d.id: d for d in DOCTORS}

DEMO_PATIENT = "patient-amaro"


def utc_now() -> datetime:
    return datetime.now(timezone.utc)


def clinic_time(day_offset: int, hour: int, minute: int = 0) -> datetime:
    day = utc_now().astimezone(CLINIC_TZ) + timedelta(days=day_offset)
    return day.replace(hour=hour, minute=minute, second=0, microsecond=0).astimezone(timezone.utc)


def _seed() -> list[Consultation]:
    def make(n, doctor_id, kind, when, reason):
        doctor = DOCTORS_BY_ID[doctor_id]
        return Consultation(
            id=f"c-{n}", patient_id=DEMO_PATIENT, doctor_id=doctor.id, doctor_name=doctor.name,
            specialty=doctor.specialty, type=kind, scheduled_at=when, reason=reason, status="scheduled",
        )

    return [
        make(1, "dr-sarah-lim", "chat", clinic_time(0, 15, 30), "Follow-up on recurring headaches."),
        make(2, "dr-aiman-rashid", "video", clinic_time(-8, 10), "Skin rash on forearm."),
        make(3, "dr-priya-nair", "chat", clinic_time(-14, 14), "Blood pressure medication review."),
    ]


consultations: list[Consultation] = _seed()
_ids = count(len(consultations) + 1)


def with_status(item: Consultation) -> Consultation:
    """Status is derived from time: a consultation is completed once its slot has passed."""
    over = item.scheduled_at + timedelta(minutes=CONSULTATION_MINUTES) <= utc_now()
    return item.model_copy(update={"status": "completed" if over else "scheduled"})


def open_slots(doctor_id: str) -> list[datetime]:
    taken = {
        c.scheduled_at
        for c in consultations
        if c.doctor_id == doctor_id and with_status(c).status == "scheduled"
    }
    earliest = utc_now() + timedelta(minutes=LEAD_MINUTES)
    slots = []
    for day in range(SLOT_DAYS):
        for minutes in range(FIRST_HOUR * 60, LAST_HOUR * 60, SLOT_MINUTES):
            slot = clinic_time(day, minutes // 60, minutes % 60)
            if slot >= earliest and slot not in taken:
                slots.append(slot)
    return slots


app = FastAPI(title="HealthLink API", version="1.0.0")
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:4200", "http://127.0.0.1:4200"],
    allow_methods=["GET", "POST"],
    allow_headers=["Content-Type"],
)


@app.exception_handler(RequestValidationError)
async def validation_error_handler(_: Request, exc: RequestValidationError):
    """Return `detail` as one readable string, which is what the frontend displays."""
    first = exc.errors()[0]
    field = ".".join(str(p) for p in first["loc"] if p != "body")
    message = first["msg"].removeprefix("Value error, ")
    return JSONResponse(status_code=422, content={"detail": f"{field}: {message}" if field else message})


@app.get("/api/doctors", response_model=list[Doctor], response_model_by_alias=True)
def list_doctors():
    return DOCTORS


@app.get("/api/doctors/{doctor_id}/slots", response_model=list[datetime])
def list_slots(doctor_id: str):
    if doctor_id not in DOCTORS_BY_ID:
        raise HTTPException(404, "Doctor not found")
    return open_slots(doctor_id)


@app.get("/api/consultations", response_model=list[Consultation])
def list_consultations(patient_id: str = Query(alias="patientId", min_length=1)):
    return [with_status(c) for c in consultations if c.patient_id == patient_id]


@app.post("/api/consultations", response_model=Consultation, status_code=201)
def create_consultation(request: BookingRequest):
    doctor = DOCTORS_BY_ID.get(request.doctor_id)
    if doctor is None:
        raise HTTPException(404, "Doctor not found")
    if request.scheduled_at not in open_slots(doctor.id):
        raise HTTPException(409, "That time is no longer available. Please pick another slot.")

    created = Consultation(
        id=f"c-{next(_ids)}",
        patient_id=request.patient_id,
        doctor_id=doctor.id,
        doctor_name=doctor.name,
        specialty=doctor.specialty,
        type=request.type,
        scheduled_at=request.scheduled_at,
        reason=request.reason,
        status="scheduled",
    )
    consultations.insert(0, created)
    return created
