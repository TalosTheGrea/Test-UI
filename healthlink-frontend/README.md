# HealthLink frontend (Part 1)

Angular 22 app for the "Book a Doctor Consultation" feature: doctor list, booking panel, My Consultations.
The signed-in patient is hardcoded as **Amaro** (`src/app/core/config.ts`).

## Run

```
npm install
npm start          # http://localhost:4200
npm test           # unit tests
npm run build
```

## Mock API vs real backend

`USE_MOCK_API` in `src/app/core/config.ts` is `false`: the app talks to the FastAPI service in `../healthlink-backend`
on `http://localhost:8000` (`ng serve` proxies `/api` there, see `proxy.conf.json`). Start the backend first.

Set `USE_MOCK_API = true` to use an in-memory fake (`src/app/core/mock-api.ts`) with no backend.

## API contract

| Method | Path                              | Body / query                                              | Response                       |
| ------ | --------------------------------- | --------------------------------------------------------- | ------------------------------ |
| GET    | `/api/doctors`                    |                                                           | `Doctor[]`                     |
| GET    | `/api/doctors/{id}/slots`         |                                                           | `string[]` (ISO date-times)    |
| GET    | `/api/consultations`              | `?patientId=patient-amaro`                                | `Consultation[]`               |
| POST   | `/api/consultations`              | `{patientId, doctorId, type, scheduledAt, reason}`        | `Consultation`, status 201     |

Shapes are in `src/app/core/models.ts`. `type` is `"chat" | "video"`, `status` is `"scheduled" | "completed"`.
Validation failures should return 4xx with FastAPI's `{ "detail": "message" }`; the form shows that text.
A POST for a slot that is no longer free should return 4xx (the UI reloads the slots and asks the user to pick again).

## Layout

- `core/` models, config, API service (`healthlink-api.ts`), mock API
- `features/consult/` page, doctor list, consultation list, booking panel (Signal Forms)
- `shared/` icon set, avatar, date formatter
