# HealthLink (Part 1)

Book-a-doctor-consultation feature: Angular frontend + FastAPI backend.

| Folder | What | Details |
| --- | --- | --- |
| `healthlink-backend/` | FastAPI API, in-memory storage | [README](healthlink-backend/README.md) |
| `healthlink-frontend/` | Angular 22 app | [README](healthlink-frontend/README.md) |

## Quick start

```
# terminal 1
cd healthlink-backend
pip install -r requirements.txt
uvicorn main:app --reload --port 8000

# terminal 2
cd healthlink-frontend
npm install
npm start          # http://localhost:4200
```

The signed-in patient is hardcoded as "Amaro". API docs: http://localhost:8000/docs
