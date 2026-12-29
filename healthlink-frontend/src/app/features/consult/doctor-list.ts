import { ChangeDetectionStrategy, Component, inject, input, output } from '@angular/core';
import { HealthlinkApi } from '../../core/healthlink-api';
import { Doctor } from '../../core/models';
import { Avatar } from '../../shared/avatar';
import { Icon } from '../../shared/icon';

@Component({
  selector: 'app-doctor-list',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Avatar, Icon],
  template: `
    <section class="card" aria-labelledby="doctors-title">
      <header>
        <h2 id="doctors-title"><app-icon name="users" /> Available Doctors</h2>
        <p>Find the right doctor for your needs. All doctors are available for online consultations.</p>
      </header>

      @if (doctors.isLoading() && !doctors.hasValue()) {
        <div class="list" aria-busy="true" aria-label="Loading doctors">
          @for (i of [1, 2, 3]; track i) {
            <div class="skeleton row-skeleton"></div>
          }
        </div>
      } @else if (doctors.error()) {
        <div class="state-msg error" role="alert">
          <app-icon name="alert" />
          <p>We couldn't load the doctors.</p>
          <button type="button" class="btn ghost" (click)="doctors.reload()">Try again</button>
        </div>
      } @else {
        <ul class="list">
          @for (doctor of doctors.value(); track doctor.id) {
            <li [class.selected]="doctor.id === selectedId()">
              <app-avatar [name]="doctor.name" [src]="doctor.avatarUrl" [size]="56" />
              <div class="info">
                <h3>{{ doctor.name }}</h3>
                <p class="specialty"><app-icon name="stethoscope" /> {{ doctor.specialty }}</p>
                <p class="availability" [class.on]="doctor.availableNow">
                  <span class="dot"></span>{{ doctor.availableNow ? 'Available now' : 'Unavailable now' }}
                </p>
              </div>
              <button
                type="button"
                class="btn primary"
                [attr.aria-label]="'Book consultation with ' + doctor.name"
                (click)="book.emit(doctor)"
              >
                <app-icon name="calendar" /> Book Consultation
              </button>
            </li>
          } @empty {
            <li class="state-msg">No doctors are available right now.</li>
          }
        </ul>
      }
    </section>
  `,
  styles: `
    h2 {
      display: flex;
      align-items: center;
      gap: 8px;
      font-size: 16px;
      color: var(--blue-700);
    }
    header p {
      margin: 2px 0 14px;
      font-size: 12px;
      color: var(--muted);
    }
    .list {
      display: grid;
      gap: 10px;
      margin: 0;
      padding: 0;
      list-style: none;
    }
    li {
      display: flex;
      align-items: center;
      gap: 14px;
      padding: 12px;
      border: 1px solid var(--line);
      border-radius: 12px;
      background: var(--surface);
      transition:
        border-color 0.15s,
        background-color 0.15s;
    }
    li.selected {
      border-color: #8db8ee;
      background: var(--blue-50);
    }
    .info {
      flex: 1;
      min-width: 0;
    }
    h3 {
      font-size: 15px;
    }
    .specialty,
    .availability {
      display: flex;
      align-items: center;
      gap: 6px;
      margin-top: 2px;
      font-size: 12px;
      color: var(--muted);
    }
    .availability {
      font-weight: 600;
    }
    .dot {
      width: 7px;
      height: 7px;
      border-radius: 50%;
      background: #98a4b5;
    }
    .availability.on {
      color: var(--green);
    }
    .availability.on .dot {
      background: var(--green);
    }
    .row-skeleton {
      height: 82px;
    }
    @media (max-width: 520px) {
      li {
        flex-wrap: wrap;
      }
      .btn {
        width: 100%;
      }
    }
  `,
})
export class DoctorList {
  protected readonly doctors = inject(HealthlinkApi).doctors;

  readonly selectedId = input<string>();
  readonly book = output<Doctor>();
}
