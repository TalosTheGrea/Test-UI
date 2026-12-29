import { HttpClient, httpResource } from '@angular/common/http';
import { Service, inject } from '@angular/core';
import { API_BASE, CURRENT_PATIENT } from './config';
import { BookingRequest, Consultation, Doctor } from './models';

/**
 * Backend contract (to be implemented with FastAPI):
 *   GET  /api/doctors                          -> Doctor[]
 *   GET  /api/doctors/{id}/slots               -> string[]   (ISO date-times)
 *   GET  /api/consultations?patientId={id}     -> Consultation[]
 *   POST /api/consultations   (BookingRequest) -> Consultation (201)
 */
@Service()
export class HealthlinkApi {
  private readonly http = inject(HttpClient);

  readonly doctors = httpResource<Doctor[]>(() => `${API_BASE}/doctors`);

  readonly consultations = httpResource<Consultation[]>(() => ({
    url: `${API_BASE}/consultations`,
    params: { patientId: CURRENT_PATIENT.id },
  }));

  /** Resource for one doctor's bookable slots. Pass a function returning undefined to skip loading. */
  doctorSlots(doctorId: () => string | undefined) {
    return httpResource<string[]>(() => {
      const id = doctorId();
      return id ? `${API_BASE}/doctors/${encodeURIComponent(id)}/slots` : undefined;
    });
  }

  book(request: BookingRequest) {
    return this.http.post<Consultation>(`${API_BASE}/consultations`, request);
  }
}
