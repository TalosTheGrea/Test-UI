import { DOCUMENT } from '@angular/common';
import { ChangeDetectionStrategy, Component, DestroyRef, inject, signal } from '@angular/core';
import { CURRENT_PATIENT } from '../../core/config';
import { HealthlinkApi } from '../../core/healthlink-api';
import { Consultation, Doctor } from '../../core/models';
import { formatWhen } from '../../shared/format-when';
import { Icon } from '../../shared/icon';
import { BookingPanel } from './booking-panel';
import { ConsultationList } from './consultation-list';
import { DoctorList } from './doctor-list';

const TOAST_MS = 6000;

@Component({
  selector: 'app-consult',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Icon, DoctorList, ConsultationList, BookingPanel],
  template: `
    <section class="hero">
      <span class="hero-icon"><app-icon name="stethoscope" /></span>
      <div>
        <p class="welcome">Welcome to HealthLink, {{ patient.name }}</p>
        <h1>Consult a Doctor</h1>
        <p class="sub">Chat or video call with a licensed doctor, 9am–10pm daily.</p>
      </div>
    </section>

    @if (toast(); as message) {
      <p class="toast" role="status"><app-icon name="check" /> {{ message }}</p>
    }

    <div class="grid">
      <app-doctor-list [selectedId]="selectedDoctor()?.id" (book)="open($event)" />
      <app-consultation-list [highlightId]="highlightId()" />
    </div>

    @if (selectedDoctor(); as doctor) {
      <div class="backdrop" (click)="close()"></div>
      <app-booking-panel [doctor]="doctor" (closed)="close()" (booked)="onBooked($event)" />
    }
  `,
  styles: `
    :host {
      display: block;
    }
    .hero {
      display: flex;
      align-items: center;
      gap: 16px;
      padding: 22px 26px;
      margin-bottom: 18px;
      border-radius: var(--radius);
      background: linear-gradient(100deg, #e1effd, #f1f8ff 60%, #f7fbff);
    }
    .hero-icon {
      display: grid;
      place-items: center;
      width: 52px;
      height: 52px;
      border-radius: 50%;
      background: #fff;
      color: var(--blue-600);
      font-size: 26px;
      box-shadow: var(--shadow);
    }
    .welcome {
      font-size: 12px;
      font-weight: 600;
      color: #0b86a8;
    }
    h1 {
      font-size: 26px;
      line-height: 1.2;
    }
    .sub {
      margin-top: 2px;
      font-size: 12.5px;
      color: var(--muted);
    }
    .grid {
      display: grid;
      grid-template-columns: minmax(0, 1.25fr) minmax(0, 1fr);
      gap: 18px;
      align-items: start;
    }
    .toast {
      display: flex;
      align-items: center;
      gap: 8px;
      margin: 0 0 16px;
      padding: 11px 14px;
      border-radius: 10px;
      background: var(--green-bg);
      color: var(--green);
      font-weight: 600;
    }
    .backdrop {
      position: fixed;
      inset: 0;
      z-index: 10;
      background: rgb(16 41 75 / 22%);
    }
    @media (max-width: 860px) {
      .grid {
        grid-template-columns: 1fr;
      }
    }
  `,
})
export class Consult {
  private readonly api = inject(HealthlinkApi);
  private readonly document = inject(DOCUMENT);

  protected readonly patient = CURRENT_PATIENT;
  protected readonly selectedDoctor = signal<Doctor | undefined>(undefined);
  protected readonly highlightId = signal<string | undefined>(undefined);
  protected readonly toast = signal('');

  private opener: HTMLElement | null = null;
  private toastTimer?: ReturnType<typeof setTimeout>;

  constructor() {
    inject(DestroyRef).onDestroy(() => clearTimeout(this.toastTimer));
  }

  protected open(doctor: Doctor) {
    this.opener = this.document.activeElement as HTMLElement | null;
    this.selectedDoctor.set(doctor);
  }

  protected close() {
    this.selectedDoctor.set(undefined);
    // Return focus to the button that opened the panel.
    queueMicrotask(() => this.opener?.focus());
  }

  protected onBooked(consultation: Consultation) {
    this.close();
    this.api.consultations.reload();
    this.highlightId.set(consultation.id);
    this.toast.set(
      `Booked a ${consultation.type === 'video' ? 'video call' : 'chat'} with ${consultation.doctorName} · ${formatWhen(consultation.scheduledAt)}`,
    );
    clearTimeout(this.toastTimer);
    this.toastTimer = setTimeout(() => this.toast.set(''), TOAST_MS);
  }
}
