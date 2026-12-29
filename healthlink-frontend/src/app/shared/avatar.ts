import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';

/** Initials avatar with a colour derived from the name. Shows the photo when `src` is given. */
@Component({
  selector: 'app-avatar',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '[style.--hue]': 'hue()', '[style.--size]': 'size()' },
  template: `
    @if (src(); as url) {
      <img [src]="url" alt="" />
    } @else {
      <span aria-hidden="true">{{ initials() }}</span>
    }
  `,
  styles: `
    :host {
      display: grid;
      place-items: center;
      flex: none;
      width: calc(var(--size) * 1px);
      height: calc(var(--size) * 1px);
      border-radius: 50%;
      overflow: hidden;
      color: hsl(var(--hue) 55% 28%);
      background: linear-gradient(145deg, hsl(var(--hue) 70% 90%), hsl(var(--hue) 65% 78%));
      font-weight: 700;
      font-size: calc(var(--size) * 0.36px);
      letter-spacing: 0.02em;
    }
    img {
      width: 100%;
      height: 100%;
      object-fit: cover;
    }
  `,
})
export class Avatar {
  readonly name = input.required<string>();
  readonly src = input<string>();
  readonly size = input(48);

  protected readonly initials = computed(() =>
    this.name()
      .replace(/^dr\.?\s+/i, '')
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0].toUpperCase())
      .join(''),
  );

  protected readonly hue = computed(() => {
    let hash = 0;
    for (const ch of this.name()) hash = (hash * 31 + ch.charCodeAt(0)) % 360;
    return hash;
  });
}
