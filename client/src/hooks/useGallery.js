import { useCallback, useEffect, useRef, useState } from 'react';
import { toast } from 'sonner';
import { galleryService } from '../services/galleryService.js';

const PAGE_SIZE = 24;

export function useGallery() {
  const [items, setItems] = useState([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(false);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState('');
  const [loadMoreError, setLoadMoreError] = useState('');
  const mounted = useRef(true);

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);

  /**
   * Page 1 is the source of truth for the list and the total count, so it is
   * also what runs after a delete. `silent` keeps an already-rendered grid on
   * screen if the follow-up sync fails instead of replacing it with an error.
   */
  const fetchFirstPage = useCallback(async ({ silent = false } = {}) => {
    if (!silent) {
      setLoading(true);
      setError('');
    }

    try {
      const data = await galleryService.list({ page: 1, limit: PAGE_SIZE });
      if (!mounted.current) return;

      setItems(data.thumbnails);
      setTotal(data.total);
      setPage(data.page);
      setHasMore(data.hasMore);
      setLoadMoreError('');
    } catch (requestError) {
      if (!mounted.current) return;

      if (silent) {
        toast.error('The list could not be refreshed. Reload the page to resync.');
      } else {
        setError(requestError.message);
      }
    } finally {
      if (mounted.current && !silent) setLoading(false);
    }
  }, []);

  const refresh = useCallback(() => fetchFirstPage(), [fetchFirstPage]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const loadMore = useCallback(async () => {
    if (loading || loadingMore || !hasMore) return;

    setLoadingMore(true);
    setLoadMoreError('');

    try {
      const data = await galleryService.list({ page: page + 1, limit: PAGE_SIZE });
      if (!mounted.current) return;

      setItems((current) => {
        const seen = new Set(current.map((item) => item.id));
        return [...current, ...data.thumbnails.filter((item) => !seen.has(item.id))];
      });
      setTotal(data.total);
      setPage(data.page);
      setHasMore(data.hasMore);
    } catch (requestError) {
      if (mounted.current) setLoadMoreError(requestError.message);
    } finally {
      if (mounted.current) setLoadingMore(false);
    }
  }, [hasMore, loading, loadingMore, page]);

  /**
   * The server owns authorization: a delete for a thumbnail the caller does not
   * own answers 404. On success we resync page 1 so the list, the total and
   * `hasMore` all come back from the server rather than client-side arithmetic.
   */
  const remove = useCallback(
    async (id) => {
      await galleryService.remove(id);

      if (mounted.current) {
        setItems((current) => current.filter((item) => item.id !== id));
        setTotal((current) => Math.max(0, current - 1));
      }

      await fetchFirstPage({ silent: true });
    },
    [fetchFirstPage],
  );

  return {
    items,
    total,
    loading,
    loadingMore,
    hasMore,
    error,
    loadMoreError,
    refresh,
    loadMore,
    remove,
  };
}
