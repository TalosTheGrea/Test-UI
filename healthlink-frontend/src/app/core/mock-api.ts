import {
  HttpErrorResponse,
  HttpEvent,
  HttpHandlerFn,
  HttpRequest,
  HttpResponse,
} from '@angular/common/http';
import { Observable, delay, of, throwError } from 'rxjs';
import { API_BASE, CURRENT_PATIENT, MAX_REASON_LENGTH } from './config';
import { BookingRequest, Consultation, Doctor } from './models';

/**
 * In-memory stand-in for the FastAPI backend, active while USE_MOCK_API is true.
 * It mirrors the planned contract, including FastAPI-style `{ detail }` error bodies.
 */

const LATENCY_MS = 350;
const FIRST_HOUR = 9;
const LAST_HOUR = 22; // consultations run 9am to 10pm
const SLOT_MINUTES = 30;
const SLOT_DAYS = 2;
const LEAD_MINUTES = 15;

const DOCTORS: Doctor[] = [
  { id: 'dr-sarah-lim', name: 'Dr. Sarah Lim', specialty: 'General Practitioner', availableNow: true },
  { id: 'dr-aiman-rashid', name: 'Dr. Aiman Rashid', specialty: 'Family Medicine', availableNow: true },
  { id: 'dr-priya-nair', name: 'Dr. Priya Nair', specialty: 'Internal Medicine', availableNow: true },
];

function at(dayOffset: number, hour: number, minute = 0): string {
  const d = new Date();
  d.setDate(d.getDate() + dayOffset);
  d.setHours(hour, minute, 0, 0);
  return d.toISOString();
}

function seedConsultations(): Consultation[] {
  const p = CURRENT_PATIENT.id;
  return [
    {
      id: 'c-1', patientId: p, doctorId: 'dr-sarah-lim', doctorName: 'Dr. Sarah Lim',
      specialty: 'General Practitioner', type: 'chat', scheduledAt: at(0, 15, 30),
      reason: 'Follow-up on recurring headaches.', status: 'scheduled',
    },
    {
      id: 'c-2', patientId: p, doctorId: 'dr-aiman-rashid', doctorName: 'Dr. Aiman Rashid',
      specialty: 'Family Medicine', type: 'video', scheduledAt: at(-8, 10, 0),
      reason: 'Skin rash on forearm.', status: 'completed',
    },
    {
      id: 'c-3', patientId: p, doctorId: 'dr-priya-nair', doctorName: 'Dr. Priya Nair',
      specialty: 'Internal Medicine', type: 'chat', scheduledAt: at(-14, 14, 0),
      reason: 'Blood pressure medication review.', status: 'completed',
    },
  ];
}

let consultations = seedConsultations();
let nextId = consultations.length + 1;

function slotsFor(doctorId: string): string[] {
  const booked = new Set(
    consultations
      .filter((c) => c.doctorId === doctorId && c.status === 'scheduled')
      .map((c) => new Date(c.scheduledAt).getTime()),
  );
  const earliest = Date.now() + LEAD_MINUTES * 60_000;
  const slots: string[] = [];
  for (let day = 0; day < SLOT_DAYS; day++) {
    for (let minutes = FIRST_HOUR * 60; minutes < LAST_HOUR * 60; minutes += SLOT_MINUTES) {
      const slot = new Date(at(day, 0));
      slot.setHours(0, minutes, 0, 0);
      if (slot.getTime() >= earliest && !booked.has(slot.getTime())) {
        slots.push(slot.toISOString());
      }
    }
  }
  return slots;
}

function validate(body: Partial<BookingRequest>): string | undefined {
  if (!body.patientId) return 'patientId is required';
  const doctor = DOCTORS.find((d) => d.id === body.doctorId);
  if (!doctor) return 'Unknown doctor';
  if (body.type !== 'chat' && body.type !== 'video') return 'type must be "chat" or "video"';
  const reason = body.reason?.trim() ?? '';
  if (!reason) return 'reason is required';
  if (reason.length > MAX_REASON_LENGTH) return `reason must be at most ${MAX_REASON_LENGTH} characters`;
  if (!body.scheduledAt || !slotsFor(doctor.id).includes(new Date(body.scheduledAt).toISOString())) {
    return 'That time is no longer available. Please pick another slot.';
  }
  return undefined;
}

function ok<T>(req: HttpRequest<unknown>, body: T, status = 200): Observable<HttpEvent<T>> {
  return of(new HttpResponse({ url: req.url, status, body })).pipe(delay(LATENCY_MS));
}

function fail(req: HttpRequest<unknown>, status: number, detail: string): Observable<never> {
  return throwError(() => new HttpErrorResponse({ url: req.url, status, error: { detail } })).pipe(
    delay(LATENCY_MS),
  ) as Observable<never>;
}

export function mockApiInterceptor(req: HttpRequest<unknown>, next: HttpHandlerFn) {
  if (!req.url.startsWith(API_BASE)) return next(req);
  const path = req.url.slice(API_BASE.length);

  if (req.method === 'GET' && path === '/doctors') {
    return ok(req, DOCTORS);
  }

  const slots = req.method === 'GET' ? path.match(/^\/doctors\/([^/]+)\/slots$/) : null;
  if (slots) {
    const id = decodeURIComponent(slots[1]);
    return DOCTORS.some((d) => d.id === id) ? ok(req, slotsFor(id)) : fail(req, 404, 'Doctor not found');
  }

  if (path === '/consultations') {
    if (req.method === 'GET') {
      const patientId = req.params.get('patientId');
      return ok(req, consultations.filter((c) => !patientId || c.patientId === patientId));
    }
    if (req.method === 'POST') {
      const body = req.body as Partial<BookingRequest>;
      const error = validate(body);
      if (error) return fail(req, 422, error);
      const doctor = DOCTORS.find((d) => d.id === body.doctorId)!;
      const created: Consultation = {
        id: `c-${nextId++}`,
        patientId: body.patientId!,
        doctorId: doctor.id,
        doctorName: doctor.name,
        specialty: doctor.specialty,
        type: body.type!,
        scheduledAt: new Date(body.scheduledAt!).toISOString(),
        reason: body.reason!.trim(),
        status: 'scheduled',
      };
      consultations = [created, ...consultations];
      return ok(req, created, 201);
    }
  }

  return fail(req, 404, 'Not found');
}
