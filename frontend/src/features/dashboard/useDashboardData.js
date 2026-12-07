import { useEffect, useState } from 'react';
import { financeService } from '../../shared/api/finance.service.js';

function monthEnd(month) {
  const [year, monthNumber] = month.split('-').map(Number);
  return `${month}-${String(new Date(year, monthNumber, 0).getDate()).padStart(2, '0')}`;
}

export function dashboardTransactionQuery({ year, month, categoryId, type }) {
  const query = { page: 1, limit: 8 };
  if (year) {
    const period = `${year}-${month}`;
    query.from = month ? `${period}-01` : `${year}-01-01`;
    query.to = month ? monthEnd(period) : `${year}-12-31`;
  }
  if (categoryId) query.categoryId = categoryId;
  if (type) query.type = type;
  return query;
}

export function useDashboardData({ token, month, filters, refreshKey }) {
  const [summary, setSummary] = useState(null);
  const [recentTransactions, setRecentTransactions] = useState([]);
  const [categories, setCategories] = useState([]);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [reloadKey, setReloadKey] = useState(0);
  const reload = () => setReloadKey((key) => key + 1);
  useEffect(() => {
    let current = true;
    setLoading(true);
    setError('');
    const txQuery = dashboardTransactionQuery(filters);

    async function loadDashboard() {
      try {
        const [value, movements, categoryList] = await Promise.all([
          financeService.dashboard(token, month),
          financeService.transactions(token, txQuery),
          financeService.categories(token),
        ]);
        if (!current) return;
        setSummary(value);
        setRecentTransactions(movements.data ?? []);
        setCategories(categoryList ?? []);
      } catch (caught) {
        if (!current) return;
        setError(caught.message || 'No pudimos cargar el resumen.');
        setSummary(null);
        setRecentTransactions([]);
      } finally {
        if (current) setLoading(false);
      }
    }
    loadDashboard();
    return () => { current = false; };
  }, [token, month, refreshKey, reloadKey, filters]);
  return { summary, recentTransactions, categories, error, loading, reload };
}
