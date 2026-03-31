'use strict';

const { FinanceTracker, Transaction, TRANSACTION_TYPES } = require('../src/finance');

// ─── Helpers ────────────────────────────────────────────────────────────────

function makeDate(year, month, day) {
  return new Date(year, month - 1, day);
}

// ─── Transaction ─────────────────────────────────────────────────────────────

describe('Transaction', () => {
  test('creates a valid income transaction', () => {
    const t = new Transaction({
      id: 1, type: 'income', amount: 1500, category: 'Salary',
      description: 'Monthly pay', date: makeDate(2025, 1, 15),
    });
    expect(t.id).toBe(1);
    expect(t.type).toBe('income');
    expect(t.amount).toBe(1500);
    expect(t.category).toBe('Salary');
    expect(t.description).toBe('Monthly pay');
  });

  test('creates a valid expense transaction', () => {
    const t = new Transaction({
      id: 2, type: 'expense', amount: 49.99, category: 'Groceries',
      date: makeDate(2025, 1, 16),
    });
    expect(t.type).toBe('expense');
    expect(t.amount).toBe(49.99);
    expect(t.description).toBe('');
  });

  test('rounds amount to 2 decimal places', () => {
    const t = new Transaction({
      id: 3, type: 'expense', amount: 10.555, category: 'Food',
      date: new Date(),
    });
    expect(t.amount).toBe(10.56);
  });

  test('trims whitespace from category and description', () => {
    const t = new Transaction({
      id: 4, type: 'income', amount: 100, category: '  Freelance  ',
      description: '  web work  ', date: new Date(),
    });
    expect(t.category).toBe('Freelance');
    expect(t.description).toBe('web work');
  });

  test('throws on invalid type', () => {
    expect(() => new Transaction({ id: 1, type: 'transfer', amount: 100, category: 'X', date: new Date() }))
      .toThrow(/Invalid transaction type/);
  });

  test('throws on zero amount', () => {
    expect(() => new Transaction({ id: 1, type: 'income', amount: 0, category: 'X', date: new Date() }))
      .toThrow(/Invalid amount/);
  });

  test('throws on negative amount', () => {
    expect(() => new Transaction({ id: 1, type: 'income', amount: -5, category: 'X', date: new Date() }))
      .toThrow(/Invalid amount/);
  });

  test('throws on non-numeric amount', () => {
    expect(() => new Transaction({ id: 1, type: 'income', amount: 'abc', category: 'X', date: new Date() }))
      .toThrow(/Invalid amount/);
  });

  test('throws on empty category', () => {
    expect(() => new Transaction({ id: 1, type: 'income', amount: 100, category: '  ', date: new Date() }))
      .toThrow(/Category/);
  });

  test('throws on invalid date', () => {
    expect(() => new Transaction({ id: 1, type: 'income', amount: 100, category: 'X', date: new Date('bad') }))
      .toThrow(/Date/);
  });

  test('throws when date is not a Date object', () => {
    expect(() => new Transaction({ id: 1, type: 'income', amount: 100, category: 'X', date: '2025-01-01' }))
      .toThrow(/Date/);
  });
});

// ─── FinanceTracker – basic ──────────────────────────────────────────────────

describe('FinanceTracker – basic operations', () => {
  let tracker;

  beforeEach(() => {
    tracker = new FinanceTracker();
  });

  test('starts with zero transactions', () => {
    expect(tracker.transactionCount).toBe(0);
    expect(tracker.getTransactions()).toEqual([]);
  });

  test('adds an income transaction and returns it', () => {
    const tx = tracker.addTransaction({ type: 'income', amount: 2000, category: 'Salary', date: new Date() });
    expect(tx.id).toBe(1);
    expect(tx.type).toBe('income');
    expect(tracker.transactionCount).toBe(1);
  });

  test('adds an expense transaction', () => {
    tracker.addTransaction({ type: 'expense', amount: 50, category: 'Groceries', date: new Date() });
    expect(tracker.transactionCount).toBe(1);
    expect(tracker.getTransactions()[0].type).toBe('expense');
  });

  test('assigns incrementing ids', () => {
    const t1 = tracker.addTransaction({ type: 'income', amount: 100, category: 'A', date: new Date() });
    const t2 = tracker.addTransaction({ type: 'expense', amount: 50, category: 'B', date: new Date() });
    expect(t1.id).toBe(1);
    expect(t2.id).toBe(2);
  });

  test('uses current date when date not provided', () => {
    const before = new Date();
    const tx = tracker.addTransaction({ type: 'income', amount: 100, category: 'A' });
    const after = new Date();
    expect(tx.date.getTime()).toBeGreaterThanOrEqual(before.getTime());
    expect(tx.date.getTime()).toBeLessThanOrEqual(after.getTime());
  });

  test('removes a transaction by id', () => {
    const tx = tracker.addTransaction({ type: 'income', amount: 100, category: 'A', date: new Date() });
    const removed = tracker.removeTransaction(tx.id);
    expect(removed).toBe(true);
    expect(tracker.transactionCount).toBe(0);
  });

  test('returns false when removing non-existent id', () => {
    expect(tracker.removeTransaction(999)).toBe(false);
  });
});

// ─── FinanceTracker – balance calculations ───────────────────────────────────

describe('FinanceTracker – balance calculations', () => {
  let tracker;

  beforeEach(() => {
    tracker = new FinanceTracker();
    tracker.addTransaction({ type: 'income', amount: 3000, category: 'Salary', date: makeDate(2025, 1, 1) });
    tracker.addTransaction({ type: 'income', amount: 500, category: 'Freelance', date: makeDate(2025, 1, 10) });
    tracker.addTransaction({ type: 'expense', amount: 1200, category: 'Rent', date: makeDate(2025, 1, 5) });
    tracker.addTransaction({ type: 'expense', amount: 250.75, category: 'Groceries', date: makeDate(2025, 1, 15) });
  });

  test('calculates total income', () => {
    expect(tracker.getTotalIncome()).toBe(3500);
  });

  test('calculates total expenses', () => {
    expect(tracker.getTotalExpenses()).toBe(1450.75);
  });

  test('calculates balance', () => {
    expect(tracker.getBalance()).toBe(2049.25);
  });

  test('balance is zero for empty tracker', () => {
    expect(new FinanceTracker().getBalance()).toBe(0);
  });

  test('balance is negative when expenses exceed income', () => {
    const t = new FinanceTracker();
    t.addTransaction({ type: 'income', amount: 100, category: 'A', date: new Date() });
    t.addTransaction({ type: 'expense', amount: 200, category: 'B', date: new Date() });
    expect(t.getBalance()).toBe(-100);
  });
});

// ─── FinanceTracker – filtering ──────────────────────────────────────────────

describe('FinanceTracker – filtering', () => {
  let tracker;

  beforeEach(() => {
    tracker = new FinanceTracker();
    tracker.addTransaction({ type: 'income', amount: 2000, category: 'Salary', date: makeDate(2025, 1, 1) });
    tracker.addTransaction({ type: 'expense', amount: 100, category: 'Groceries', date: makeDate(2025, 1, 5) });
    tracker.addTransaction({ type: 'expense', amount: 60, category: 'Groceries', date: makeDate(2025, 2, 3) });
    tracker.addTransaction({ type: 'income', amount: 400, category: 'Freelance', date: makeDate(2025, 2, 10) });
  });

  test('filters by type', () => {
    expect(tracker.getTransactions({ type: 'income' })).toHaveLength(2);
    expect(tracker.getTransactions({ type: 'expense' })).toHaveLength(2);
  });

  test('filters by category', () => {
    const groceries = tracker.getTransactions({ category: 'Groceries' });
    expect(groceries).toHaveLength(2);
    groceries.forEach(t => expect(t.category).toBe('Groceries'));
  });

  test('filters by date range', () => {
    const jan = tracker.getTransactions({ startDate: makeDate(2025, 1, 1), endDate: makeDate(2025, 1, 31) });
    expect(jan).toHaveLength(2);
  });

  test('filters by type and category', () => {
    const result = tracker.getTransactions({ type: 'expense', category: 'Groceries' });
    expect(result).toHaveLength(2);
    result.forEach(t => {
      expect(t.type).toBe('expense');
      expect(t.category).toBe('Groceries');
    });
  });

  test('filters income by date range', () => {
    const result = tracker.getTransactions({ type: 'income', startDate: makeDate(2025, 2, 1), endDate: makeDate(2025, 2, 28) });
    expect(result).toHaveLength(1);
    expect(result[0].amount).toBe(400);
  });
});

// ─── FinanceTracker – category summary ───────────────────────────────────────

describe('FinanceTracker – category summary', () => {
  let tracker;

  beforeEach(() => {
    tracker = new FinanceTracker();
    tracker.addTransaction({ type: 'expense', amount: 100, category: 'Groceries', date: new Date() });
    tracker.addTransaction({ type: 'expense', amount: 50.5, category: 'Groceries', date: new Date() });
    tracker.addTransaction({ type: 'expense', amount: 1200, category: 'Rent', date: new Date() });
    tracker.addTransaction({ type: 'income', amount: 3000, category: 'Salary', date: new Date() });
  });

  test('returns expense summary by category', () => {
    const summary = tracker.getCategorySummary('expense');
    expect(summary).toEqual({ Groceries: 150.5, Rent: 1200 });
  });

  test('returns income summary by category', () => {
    const summary = tracker.getCategorySummary('income');
    expect(summary).toEqual({ Salary: 3000 });
  });

  test('returns empty object when no transactions of that type', () => {
    const t = new FinanceTracker();
    expect(t.getCategorySummary('expense')).toEqual({});
  });

  test('defaults to expense summary', () => {
    const summary = tracker.getCategorySummary();
    expect(summary).toHaveProperty('Groceries');
    expect(summary).toHaveProperty('Rent');
  });
});

// ─── FinanceTracker – monthly summary ────────────────────────────────────────

describe('FinanceTracker – monthly summary', () => {
  let tracker;

  beforeEach(() => {
    tracker = new FinanceTracker();
    tracker.addTransaction({ type: 'income', amount: 3000, category: 'Salary', date: makeDate(2025, 1, 1) });
    tracker.addTransaction({ type: 'expense', amount: 1000, category: 'Rent', date: makeDate(2025, 1, 5) });
    tracker.addTransaction({ type: 'expense', amount: 200, category: 'Groceries', date: makeDate(2025, 1, 20) });
    tracker.addTransaction({ type: 'income', amount: 500, category: 'Freelance', date: makeDate(2025, 2, 1) });
    tracker.addTransaction({ type: 'expense', amount: 150, category: 'Utilities', date: makeDate(2025, 2, 15) });
    // Different year – should be excluded
    tracker.addTransaction({ type: 'income', amount: 9999, category: 'Bonus', date: makeDate(2024, 12, 31) });
  });

  test('returns monthly income and expenses', () => {
    const summary = tracker.getMonthlySummary(2025);
    expect(summary['2025-01'].income).toBe(3000);
    expect(summary['2025-01'].expenses).toBe(1200);
    expect(summary['2025-01'].balance).toBe(1800);
  });

  test('includes all months with transactions', () => {
    const summary = tracker.getMonthlySummary(2025);
    expect(Object.keys(summary)).toEqual(expect.arrayContaining(['2025-01', '2025-02']));
  });

  test('calculates february correctly', () => {
    const summary = tracker.getMonthlySummary(2025);
    expect(summary['2025-02'].income).toBe(500);
    expect(summary['2025-02'].expenses).toBe(150);
    expect(summary['2025-02'].balance).toBe(350);
  });

  test('excludes transactions from other years', () => {
    const summary = tracker.getMonthlySummary(2025);
    expect(Object.keys(summary)).not.toContain('2024-12');
  });

  test('returns empty object for year with no transactions', () => {
    expect(tracker.getMonthlySummary(2000)).toEqual({});
  });
});

// ─── FinanceTracker – budgets ─────────────────────────────────────────────────

describe('FinanceTracker – budgets', () => {
  let tracker;

  beforeEach(() => {
    tracker = new FinanceTracker();
    tracker.setBudget('Groceries', 300);
    tracker.addTransaction({ type: 'expense', amount: 120, category: 'Groceries', date: makeDate(2025, 3, 5) });
    tracker.addTransaction({ type: 'expense', amount: 80, category: 'Groceries', date: makeDate(2025, 3, 15) });
  });

  test('returns correct budget status when under budget', () => {
    const status = tracker.getBudgetStatus('Groceries', 2025, 3);
    expect(status.limit).toBe(300);
    expect(status.spent).toBe(200);
    expect(status.remaining).toBe(100);
    expect(status.overBudget).toBe(false);
  });

  test('detects over-budget status', () => {
    tracker.addTransaction({ type: 'expense', amount: 150, category: 'Groceries', date: makeDate(2025, 3, 25) });
    const status = tracker.getBudgetStatus('Groceries', 2025, 3);
    expect(status.spent).toBe(350);
    expect(status.remaining).toBe(-50);
    expect(status.overBudget).toBe(true);
  });

  test('only counts expenses in the specified month', () => {
    // Add an expense in a different month
    tracker.addTransaction({ type: 'expense', amount: 500, category: 'Groceries', date: makeDate(2025, 4, 1) });
    const status = tracker.getBudgetStatus('Groceries', 2025, 3);
    expect(status.spent).toBe(200); // April expense excluded
  });

  test('throws when budget not set for category', () => {
    expect(() => tracker.getBudgetStatus('Entertainment', 2025, 3))
      .toThrow(/No budget set/);
  });

  test('throws on invalid budget limit', () => {
    expect(() => tracker.setBudget('Food', -10)).toThrow(/non-negative/);
    expect(() => tracker.setBudget('Food', 'abc')).toThrow(/non-negative/);
  });

  test('throws on invalid budget category', () => {
    expect(() => tracker.setBudget('', 100)).toThrow(/Category/);
    expect(() => tracker.setBudget('  ', 100)).toThrow(/Category/);
  });

  test('allows zero budget limit', () => {
    tracker.setBudget('Entertainment', 0);
    const status = tracker.getBudgetStatus('Entertainment', 2025, 3);
    expect(status.limit).toBe(0);
  });

  test('budget status is zero spent when no expenses in month', () => {
    const status = tracker.getBudgetStatus('Groceries', 2025, 1);
    expect(status.spent).toBe(0);
    expect(status.remaining).toBe(300);
  });
});

// ─── TRANSACTION_TYPES constant ───────────────────────────────────────────────

describe('TRANSACTION_TYPES', () => {
  test('exposes INCOME and EXPENSE constants', () => {
    expect(TRANSACTION_TYPES.INCOME).toBe('income');
    expect(TRANSACTION_TYPES.EXPENSE).toBe('expense');
  });

  test('is frozen (immutable)', () => {
    expect(Object.isFrozen(TRANSACTION_TYPES)).toBe(true);
  });
});
