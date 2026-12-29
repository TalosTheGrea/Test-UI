import { HttpErrorResponse } from '@angular/common/http';
import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  afterNextRender,
  computed,
  inject,
  input,
  output,
  signal,
  viewChild,
} from '@angular/core';
import { FormField, form, maxLength, required, submit, validate } from '@angular/forms/signals';
import { firstValueFrom } from 'rxjs';
import { MAX_REASON_LENGTH, CURRENT_PATIENT } from '../../core/config';
import { HealthlinkApi } from '../../core/healthlink-api';
import { Consultation, ConsultationType, Doctor } from '../../core/models';
import { Avatar } from '../../shared/avatar';
import { formatWhen } from '../../shared/format-when';
import { Icon } from '../../shared/icon';

const FOCUSABLE = 'button, input, select, textarea, [href], [tabindex]:not([tabindex="-1"])';

@Component({
  selector: 'app-booking-panel',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [FormField, Avatar, Icon],
  host: {
    role: 'dialog',
    'aria-modal': 'true',
    'aria-labelledby': 'booking-title',
    '(document:keydown.escape)': 'closed.emit()',
    '(keydown.tab)': 'trapFocus($event)',
  },
  templateUrl: './booking-panel.html',
  styleUrl: './booking-panel.scss',
})
export class BookingPanel {
  private readonly api = inject(HealthlinkApi);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);

  readonly doctor = input.required<Doctor>();
  readonly closed = output<void>();
  readonly booked = output<Consultation>();

  protected readonly maxReason = MAX_REASON_LENGTH;
  protected readonly closeButton = viewChild.required<ElementRef<HTMLButtonElement>>('closeButton');

  protected readonly types: { value: ConsultationType; label: string; hint: string }[] = [
    { value: 'chat', label: 'Chat', hint: 'Text-based consultation (usually faster)' },
    { value: 'video', label: 'Video Call', hint: 'Face-to-face consultation via video' },
  ];

  private readonly model = signal({ type: 'chat' as ConsultationType, slot: '', reason: '' });

  protected readonly bookingForm = form(this.model, (path) => {
    required(path.slot, { message: 'Please choose a preferred time.' });
    required(path.reason, { message: 'Please tell the doctor why you are visiting.' });
    validate(path.reason, ({ value }) =>
      value().length > 0 && value().trim() === ''
        ? { kind: 'blank', message: 'Please tell the doctor why you are visiting.' }
        : undefined,
    );
    maxLength(path.reason, MAX_REASON_LENGTH, {
      message: `Please keep it within ${MAX_REASON_LENGTH} characters.`,
    });
  });

  protected readonly slots = this.api.doctorSlots(() => this.doctor().id);
  protected readonly slotOptions = computed(() =>
    (this.slots.hasValue() ? this.slots.value() : []).map((iso) => ({ iso, label: formatWhen(iso) })),
  );
  protected readonly reasonLength = computed(() => this.model().reason.length);

  protected readonly busy = signal(false);
  protected readonly submitError = signal('');

  constructor() {
    afterNextRender(() => this.closeButton().nativeElement.focus());
  }

  protected async confirm(event: Event) {
    event.preventDefault();
    if (this.busy()) return;
    this.submitError.set('');

    await submit(this.bookingForm, async () => {
      const { type, slot, reason } = this.model();
      this.busy.set(true);
      try {
        const created = await firstValueFrom(
          this.api.book({
            patientId: CURRENT_PATIENT.id,
            doctorId: this.doctor().id,
            type,
            scheduledAt: slot,
            reason: reason.trim(),
          }),
        );
        this.booked.emit(created);
      } catch (error) {
        this.submitError.set(this.messageFor(error));
        if (error instanceof HttpErrorResponse && error.status >= 400 && error.status < 500) {
          // The slot may have been taken: refresh the list and make the user pick again.
          this.model.update((m) => ({ ...m, slot: '' }));
          this.slots.reload();
        }
      } finally {
        this.busy.set(false);
      }
    });
  }

  private messageFor(error: unknown): string {
    if (error instanceof HttpErrorResponse) {
      if (error.status === 0) return 'Cannot reach the server. Check your connection and try again.';
      const detail = (error.error as { detail?: unknown } | null)?.detail;
      if (typeof detail === 'string') return detail;
    }
    return 'Something went wrong while booking. Please try again.';
  }

  /** Keeps Tab / Shift+Tab inside the dialog while it is open. */
  protected trapFocus(event: Event) {
    const e = event as KeyboardEvent;
    const items = Array.from(this.host.nativeElement.querySelectorAll<HTMLElement>(FOCUSABLE)).filter(
      (el) => !(el as HTMLButtonElement).disabled && el.offsetParent !== null,
    );
    if (!items.length) return;
    const first = items[0];
    const last = items[items.length - 1];
    const active = document.activeElement;
    if (e.shiftKey && active === first) {
      e.preventDefault();
      last.focus();
    } else if (!e.shiftKey && active === last) {
      e.preventDefault();
      first.focus();
    }
  }
}
