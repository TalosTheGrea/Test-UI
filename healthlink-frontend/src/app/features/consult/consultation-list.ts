import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { HealthlinkApi } from '../../core/healthlink-api';
import { Consultation } from '../../core/models';
import { FormatWhen } from '../../shared/format-when';
import { Icon } from '../../shared/icon';

@Component({
  selector: 'app-consultation-list',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Icon, FormatWhen],
  template: `
    <section class="card" aria-labelledby="consultations-title">
      <header>
        <h2 id="consultations-title"><app-icon name="calendar" /> My Consultations</h2>
        <p>View your upcoming and past consultations.</p>
      </header>

      @if (consultations.isLoading() && !consultations.hasValue()) {
        <div class="list" aria-busy="true" aria-label="Loading consultations">
          @for (i of [1, 2, 3]; track i) {
            <div class="skeleton row-skeleton"></div>
          }
        </div>
      } @else if (consultations.error()) {
        <div class="state-msg error" role="alert">
          <app-icon name="alert" />
          <p>We couldn't load your consultations.</p>
          <button type="button" class="btn ghost" (click)="consultations.reload()">Try again</button>
        </div>
      } @else {
        <ul class="list">
          @for (item of sorted(); track item.id) {
            <li [class.just-booked]="item.id === highlightId()">
              <span class="type" [class.video]="item.type === 'video'">
                <app-icon [name]="item.type === 'video' ? 'video' : 'chat'" />
                <span class="visually-hidden">{{ item.type === 'video' ? 'Video call' : 'Chat' }}</span>
              </span>
              <div class="info">
                <div class="top">
                  <h3>{{ item.doctorName }}</h3>
                  <span class="badge" [class]="item.status">{{ item.status === 'scheduled' ? 'Scheduled' : 'Completed' }}</span>
                </div>
                <p class="meta">{{ item.specialty }} · {{ item.type === 'video' ? 'Video Call' : 'Chat' }}</p>
                <p class="meta when"><app-icon name="calendar" /> {{ item.scheduledAt | formatWhen }}</p>
              </div>
            </li>
          } @empty {
            <li class="state-msg">
              <app-icon name="calendar" />
              <p>No consultations yet. Book your first one with a doctor.</p>
            </li>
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
      gap: 8px;
      margin: 0;
      padding: 0;
      list-style: none;
    }
    li {
      display: flex;
      gap: 12px;
      padding: 12px;
      border: 1px solid var(--line);
      border-radius: 12px;
    }
    li.just-booked {
      animation: flash 1.8s ease-out;
    }
    @keyframes flash {
      from {
        background: var(--blue-100);
        border-color: #8db8ee;
      }
    }
    .type {
      display: grid;
      place-items: center;
      flex: none;
      width: 34px;
      height: 34px;
      border-radius: 50%;
      font-size: 17px;
      color: var(--blue-600);
      background: var(--blue-50);
    }
    .type.video {
      color: var(--green);
      background: var(--green-bg);
    }
    .info {
      flex: 1;
      min-width: 0;
    }
    .top {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
    }
    h3 {
      font-size: 13px;
    }
    .meta {
      display: flex;
      align-items: center;
      gap: 6px;
      margin-top: 2px;
      font-size: 11.5px;
      color: var(--muted);
    }
    .badge {
      padding: 2px 9px;
      border-radius: 999px;
      font-size: 10.5px;
      font-weight: 700;
      white-space: nowrap;
    }
    .badge.scheduled {
      color: var(--violet);
      background: var(--violet-bg);
    }
    .badge.completed {
      color: var(--green);
      background: var(--green-bg);
    }
    .row-skeleton {
      height: 74px;
    }
  `,
})
export class ConsultationList {
  protected readonly consultations = inject(HealthlinkApi).consultations;

  /** Id of a just-created consultation, briefly highlighted. */
  readonly highlightId = input<string>();

  /** Upcoming first (soonest on top), then past (most recent on top). */
  protected readonly sorted = computed<Consultation[]>(() => {
    const items = this.consultations.hasValue() ? [...this.consultations.value()] : [];
    const time = (c: Consultation) => new Date(c.scheduledAt).getTime();
    const upcoming = items.filter((c) => c.status === 'scheduled').sort((a, b) => time(a) - time(b));
    const past = items.filter((c) => c.status !== 'scheduled').sort((a, b) => time(b) - time(a));
    return [...upcoming, ...past];
  });
}
