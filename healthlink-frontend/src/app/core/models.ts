export type ConsultationType = 'chat' | 'video';
export type ConsultationStatus = 'scheduled' | 'completed';

export interface Patient {
  id: string;
  name: string;
}

export interface Doctor {
  id: string;
  name: string;
  specialty: string;
  /** True when the doctor can take a consultation right now. */
  availableNow: boolean;
  avatarUrl?: string;
}

export interface Consultation {
  id: string;
  patientId: string;
  doctorId: string;
  doctorName: string;
  specialty: string;
  type: ConsultationType;
  /** ISO 8601 date-time. */
  scheduledAt: string;
  reason: string;
  status: ConsultationStatus;
}

export interface BookingRequest {
  patientId: string;
  doctorId: string;
  type: ConsultationType;
  /** ISO 8601 date-time, one of the doctor's available slots. */
  scheduledAt: string;
  reason: string;
}
