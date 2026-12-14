import { useEffect, useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, Search } from 'lucide-react';
import { EmptyState, Spinner } from './ui.jsx';

/**
 * Generic data table with client-side search + pagination.
 * columns: [{ key, label, search?(row), render?(row) }]
 */
export default function DataTable({
  columns,
  data = [],
  loading = false,
  searchPlaceholder = 'Search…',
  filters = null,
  pageSize = 8,
  emptyTitle = 'No records found',
  emptyMessage = 'Try adjusting your search or filters.',
}) {
  const [query, setQuery] = useState('');
  const [page, setPage] = useState(1);

  useEffect(() => setPage(1), [query, data]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return data;
    return data.filter((row) =>
      columns.some((c) => {
        const raw = c.search ? c.search(row) : row[c.key];
        return String(raw ?? '').toLowerCase().includes(q);
      }),
    );
  }, [data, query, columns]);

  const pages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const current = Math.min(page, pages);
  const rows = filtered.slice((current - 1) * pageSize, current * pageSize);

  return (
    <div className="card overflow-hidden">
      <div className="flex flex-col gap-3 border-b border-slate-200/70 p-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative w-full sm:max-w-xs">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" aria-hidden="true" />
          <label htmlFor="table-search" className="sr-only">
            {searchPlaceholder}
          </label>
          <input
            id="table-search"
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={searchPlaceholder}
            className="input pl-9"
          />
        </div>
        {filters && <div className="flex flex-wrap items-center gap-2">{filters}</div>}
      </div>

      <div className="overflow-x-auto">
        <table className="min-w-full divide-y divide-slate-200">
          <thead className="bg-slate-50">
            <tr>
              {columns.map((c) => (
                <th key={c.key} scope="col" className="th whitespace-nowrap">
                  {c.label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 bg-white">
            {loading ? (
              <tr>
                <td colSpan={columns.length} className="td py-10 text-center">
                  <Spinner className="mx-auto h-6 w-6 text-primary-600" />
                </td>
              </tr>
            ) : rows.length === 0 ? (
              <tr>
                <td colSpan={columns.length}>
                  <EmptyState title={emptyTitle} message={emptyMessage} />
                </td>
              </tr>
            ) : (
              rows.map((row, i) => (
                <tr key={row._id || i} className="transition-colors hover:bg-primary-50/40">
                  {columns.map((c) => (
                    <td key={c.key} className="td whitespace-nowrap">
                      {c.render ? c.render(row) : String(row[c.key] ?? '—')}
                    </td>
                  ))}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {!loading && filtered.length > pageSize && (
        <div className="flex items-center justify-between border-t border-slate-200/70 px-4 py-3 text-sm text-slate-600">
          <p>
            Page {current} of {pages} · {filtered.length} record{filtered.length === 1 ? '' : 's'}
          </p>
          <div className="flex gap-1">
            <button
              type="button"
              className="btn-secondary btn-sm"
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              disabled={current <= 1}
              aria-label="Previous page"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <button
              type="button"
              className="btn-secondary btn-sm"
              onClick={() => setPage((p) => Math.min(pages, p + 1))}
              disabled={current >= pages}
              aria-label="Next page"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
