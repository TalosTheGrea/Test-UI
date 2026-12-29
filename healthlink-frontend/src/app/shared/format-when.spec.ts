import { formatWhen } from './format-when';

describe('formatWhen', () => {
  const now = new Date(2026, 8, 10, 12, 0); // 10 Sep 2026, noon

  it('says Today for the same day', () => {
    expect(formatWhen(new Date(2026, 8, 10, 15, 30).toISOString(), now)).toBe('Today, 3:30 PM');
  });

  it('says Tomorrow for the next day', () => {
    expect(formatWhen(new Date(2026, 8, 11, 9, 0).toISOString(), now)).toBe('Tomorrow, 9:00 AM');
  });

  it('uses a full date otherwise', () => {
    expect(formatWhen(new Date(2026, 8, 2, 14, 0).toISOString(), now)).toBe('02 Sep 2026, 2:00 PM');
  });
});
