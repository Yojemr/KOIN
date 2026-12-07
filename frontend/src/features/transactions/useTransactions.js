import { useEffect, useState } from 'react';
import { financeService } from '../../shared/api/finance.service.js';

const EMPTY_RESULT = { data: [], pagination: { page: 1, totalPages: 0, total: 0 } };

export function useTransactions({ token, filters, page, refreshKey }) {
  const [result, setResult] = useState(EMPTY_RESULT);
  const [categories, setCategories] = useState([]);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [reloadKey, setReloadKey] = useState(0);
  useEffect(() => {
    let current = true;
    setError('');
    setLoading(true);
    async function load() {
      try {
        const [transactions, categoryList] = await Promise.all([
          financeService.transactions(token, { ...filters, page, limit: 15 }),
          financeService.categories(token),
        ]);
        if (!current) return;
        setResult(transactions);
        setCategories(categoryList);
      } catch (caught) {
        if (!current) return;
        setResult(EMPTY_RESULT);
        setError(caught.message || 'No pudimos cargar los movimientos.');
      } finally {
        if (current) setLoading(false);
      }
    }
    load();
    return () => { current = false; };
  }, [token, filters, page, refreshKey, reloadKey]);
  const reload = () => setReloadKey((key) => key + 1);
  return { result, categories, error, loading, reload };
}
