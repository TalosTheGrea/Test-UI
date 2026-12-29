from fastapi.testclient import TestClient

import main

client = TestClient(main.app)
PATIENT = "patient-amaro"


def book(slot, **overrides):
    body = {"patientId": PATIENT, "doctorId": "dr-sarah-lim", "type": "video",
            "scheduledAt": slot, "reason": "Sore throat"}
    return client.post("/api/consultations", json={**body, **overrides})


def first_slot(doctor="dr-sarah-lim"):
    return client.get(f"/api/doctors/{doctor}/slots").json()[0]


def test_lists_doctors_in_camel_case():
    data = client.get("/api/doctors").json()
    assert len(data) == 3
    assert {"id", "name", "specialty", "availableNow"} <= data[0].keys()


def test_slots_are_future_and_within_clinic_hours():
    slots = client.get("/api/doctors/dr-sarah-lim/slots").json()
    assert slots
    for s in slots:
        hour = main.datetime.fromisoformat(s.replace("Z", "+00:00")).astimezone(main.CLINIC_TZ).hour
        assert main.FIRST_HOUR <= hour < main.LAST_HOUR


def test_unknown_doctor_slots_404():
    assert client.get("/api/doctors/nope/slots").status_code == 404


def test_seeded_consultations_for_patient():
    items = client.get("/api/consultations", params={"patientId": PATIENT}).json()
    assert {c["status"] for c in items} >= {"completed"}
    assert client.get("/api/consultations", params={"patientId": "someone-else"}).json() == []


def test_booking_creates_consultation_and_consumes_slot():
    slot = first_slot("dr-priya-nair")
    response = book(slot, doctorId="dr-priya-nair", reason="  Cough  ")
    assert response.status_code == 201
    created = response.json()
    assert created["status"] == "scheduled"
    assert created["doctorName"] == "Dr. Priya Nair"
    assert created["reason"] == "Cough"
    assert slot not in client.get("/api/doctors/dr-priya-nair/slots").json()
    listed = client.get("/api/consultations", params={"patientId": PATIENT}).json()
    assert created["id"] in [c["id"] for c in listed]


def test_double_booking_is_rejected():
    slot = first_slot("dr-aiman-rashid")
    assert book(slot, doctorId="dr-aiman-rashid").status_code == 201
    again = book(slot, doctorId="dr-aiman-rashid")
    assert again.status_code == 409
    assert "no longer available" in again.json()["detail"]


def test_validation_errors_use_string_detail():
    slot = first_slot()
    for bad in ({"type": "phone"}, {"reason": "   "}, {"reason": "x" * 501}, {"scheduledAt": "2030-01-01T10:00:00"}):
        response = book(slot, **bad)
        assert response.status_code == 422
        assert isinstance(response.json()["detail"], str)


def test_unknown_doctor_booking_404():
    assert book(first_slot(), doctorId="nope").status_code == 404
