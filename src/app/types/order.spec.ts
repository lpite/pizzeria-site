import {
  ORDER_STATUSES,
  ORDER_STATUS_LABELS,
  type OrderStatus,
} from './order';

describe('order statuses', () => {
  it('has a Ukrainian label for every status', () => {
    for (const status of ORDER_STATUSES) {
      expect(ORDER_STATUS_LABELS[status]).toBeTruthy();
    }
  });

  it('covers the full lifecycle', () => {
    expect(ORDER_STATUSES).toEqual([
      'new',
      'preparing',
      'delivering',
      'done',
      'cancelled',
    ]);
  });

  it('labels are distinct', () => {
    const labels = ORDER_STATUSES.map(
      (status: OrderStatus) => ORDER_STATUS_LABELS[status]
    );
    expect(new Set(labels).size).toBe(labels.length);
  });
});
