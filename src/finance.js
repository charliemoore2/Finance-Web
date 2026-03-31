'use strict';

/**
 * Finance tracker core logic.
 * Handles transactions, balance calculations, budgets, and summaries.
 */

const TRANSACTION_TYPES = Object.freeze({ INCOME: 'income', EXPENSE: 'expense' });

class Transaction {
  constructor({ id, type, amount, category, description = '', date }) {
    if (!Object.values(TRANSACTION_TYPES).includes(type)) {
      throw new Error(`Invalid transaction type: "${type}". Must be "income" or "expense".`);
    }
    if (typeof amount !== 'number' || isNaN(amount) || amount <= 0) {
      throw new Error(`Invalid amount: ${amount}. Must be a positive number.`);
    }
    if (!category || typeof category !== 'string' || category.trim() === '') {
      throw new Error('Category is required and must be a non-empty string.');
    }
    if (!(date instanceof Date) || isNaN(date.getTime())) {
      throw new Error('Date must be a valid Date object.');
    }

    this.id = id;
    this.type = type;
    this.amount = Math.round(amount * 100) / 100; // round to cents
    this.category = category.trim();
    this.description = description.trim();
    this.date = date;
  }
}

class FinanceTracker {
  constructor() {
    this._transactions = [];
    this._nextId = 1;
    this._budgets = {}; // { category: limit }
  }

  /**
   * Add a new transaction.
   * @returns {Transaction} The created transaction.
   */
  addTransaction({ type, amount, category, description = '', date = new Date() }) {
    const tx = new Transaction({ id: this._nextId++, type, amount, category, description, date });
    this._transactions.push(tx);
    return tx;
  }

  /**
   * Remove a transaction by id.
   * @returns {boolean} True if removed, false if not found.
   */
  removeTransaction(id) {
    const idx = this._transactions.findIndex(t => t.id === id);
    if (idx === -1) return false;
    this._transactions.splice(idx, 1);
    return true;
  }

  /** Return a copy of all transactions, optionally filtered. */
  getTransactions({ type, category, startDate, endDate } = {}) {
    return this._transactions.filter(t => {
      if (type && t.type !== type) return false;
      if (category && t.category !== category) return false;
      if (startDate && t.date < startDate) return false;
      if (endDate && t.date > endDate) return false;
      return true;
    });
  }

  /** Total income across all transactions (or filtered). */
  getTotalIncome(filters = {}) {
    return this.getTransactions({ ...filters, type: TRANSACTION_TYPES.INCOME })
      .reduce((sum, t) => sum + t.amount, 0);
  }

  /** Total expenses across all transactions (or filtered). */
  getTotalExpenses(filters = {}) {
    return this.getTransactions({ ...filters, type: TRANSACTION_TYPES.EXPENSE })
      .reduce((sum, t) => sum + t.amount, 0);
  }

  /** Net balance (income - expenses). */
  getBalance(filters = {}) {
    return Math.round((this.getTotalIncome(filters) - this.getTotalExpenses(filters)) * 100) / 100;
  }

  /**
   * Get a summary of spending by category.
   * @returns {Object} { categoryName: totalAmount }
   */
  getCategorySummary(type = TRANSACTION_TYPES.EXPENSE) {
    const summary = {};
    this.getTransactions({ type }).forEach(t => {
      summary[t.category] = Math.round(((summary[t.category] || 0) + t.amount) * 100) / 100;
    });
    return summary;
  }

  /**
   * Get a monthly summary for a given year.
   * @returns {Object} { 'YYYY-MM': { income, expenses, balance } }
   */
  getMonthlySummary(year) {
    const summary = {};
    this._transactions.forEach(t => {
      if (t.date.getFullYear() !== year) return;
      const key = `${year}-${String(t.date.getMonth() + 1).padStart(2, '0')}`;
      if (!summary[key]) summary[key] = { income: 0, expenses: 0, balance: 0 };
      if (t.type === TRANSACTION_TYPES.INCOME) {
        summary[key].income = Math.round((summary[key].income + t.amount) * 100) / 100;
      } else {
        summary[key].expenses = Math.round((summary[key].expenses + t.amount) * 100) / 100;
      }
      summary[key].balance = Math.round((summary[key].income - summary[key].expenses) * 100) / 100;
    });
    return summary;
  }

  /**
   * Set a monthly budget limit for a category.
   */
  setBudget(category, limit) {
    if (!category || typeof category !== 'string' || category.trim() === '') {
      throw new Error('Category must be a non-empty string.');
    }
    if (typeof limit !== 'number' || isNaN(limit) || limit < 0) {
      throw new Error('Budget limit must be a non-negative number.');
    }
    this._budgets[category.trim()] = limit;
  }

  /**
   * Check budget status for a category in a given month/year.
   * @returns {{ limit, spent, remaining, overBudget }}
   */
  getBudgetStatus(category, year, month) {
    const limit = this._budgets[category];
    if (limit === undefined) throw new Error(`No budget set for category "${category}".`);

    const startDate = new Date(year, month - 1, 1);
    const endDate = new Date(year, month, 0, 23, 59, 59, 999); // last ms of last day
    const spent = this.getTotalExpenses({ category, startDate, endDate });
    const remaining = Math.round((limit - spent) * 100) / 100;

    return {
      limit,
      spent: Math.round(spent * 100) / 100,
      remaining,
      overBudget: remaining < 0,
    };
  }

  /** Return the count of all transactions. */
  get transactionCount() {
    return this._transactions.length;
  }
}

module.exports = { FinanceTracker, Transaction, TRANSACTION_TYPES };
