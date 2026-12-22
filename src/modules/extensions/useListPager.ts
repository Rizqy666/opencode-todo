import { useMemo, useState } from "react";

export const EXTENSION_PAGE_SIZE = 8;

export function useListPager<T>(items: T[], searchText: (item: T) => string) {
  const [query, setQueryState] = useState("");
  const [page, setPage] = useState(0);
  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase();
    if (!needle) return items;
    return items.filter((item) => searchText(item).toLowerCase().includes(needle));
  }, [items, query, searchText]);
  const pageCount = Math.max(1, Math.ceil(filtered.length / EXTENSION_PAGE_SIZE));
  const safePage = Math.min(page, pageCount - 1);
  const paged = filtered.slice(
    safePage * EXTENSION_PAGE_SIZE,
    (safePage + 1) * EXTENSION_PAGE_SIZE,
  );
  const setQuery = (value: string) => {
    setQueryState(value);
    setPage(0);
  };
  return {
    query,
    setQuery,
    page: safePage,
    setPage,
    pageCount,
    paged,
    total: items.length,
    filteredCount: filtered.length,
  };
}