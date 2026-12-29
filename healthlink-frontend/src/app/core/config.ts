import { Patient } from './models';

/** Base URL of the backend (FastAPI). `ng serve` proxies /api to localhost:8000, see proxy.conf.json. */
export const API_BASE = '/api';

/**
 * While the backend does not exist yet, an in-memory fake answers /api requests.
 * Set to false to talk to the real API.
 */
export const USE_MOCK_API = false;

/** No login in this assessment: the signed-in patient is hardcoded. */
export const CURRENT_PATIENT: Patient = { id: 'patient-amaro', name: 'Amaro' };

export const MAX_REASON_LENGTH = 500;
