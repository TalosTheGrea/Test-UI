# HealthLink API (Part 1 backend)

FastAPI service with in-memory storage and seeded data (3 doctors, 3 consultations for the demo patient `patient-amaro`).
Data resets when the server restarts.

## Run

```
pip install -r requirements.txt
uvicorn main:app --reload --port 8000
```

Interactive docs: http://localhost:8000/docs. Tests: `python -m pytest -q` (needs `pytest` and `httpx`).

## Endpoints

| Method | Path                         | Notes                                                                 |
| ------ | ---------------------------- | --------------------------------------------------------------------- |
| GET    | `/api/doctors`               | All doctors.                                                          |
| GET    | `/api/doctors/{id}/slots`    | Free 30-minute slots for today and tomorrow, 9am to 10pm Malaysia time. |
| GET    | `/api/consultations`         | Requires `?patientId=`. Status is derived from time (past = completed). |
| POST   | `/api/consultations`         | Body `{patientId, doctorId, type, scheduledAt, reason}`. Returns 201.  |

Errors: 404 unknown doctor, 409 slot already taken, 422 invalid input. The body is always `{"detail": "<message>"}`.
JSON fields are camelCase.

## Design notes

- Slots are computed on request and exclude the doctor's already-scheduled times, so double booking returns 409.
- Clinic time is a fixed UTC+8 offset (Malaysia has no daylight saving), so hours are right on any server.
- CORS allows `http://localhost:4200`; the Angular dev server also proxies `/api` here.
