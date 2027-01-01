// Bound public catalogue reads without automatically retrying or changing booking writes.
export const CATALOG_REQUEST_TIMEOUT_MS = 15000;

export function startCatalogRequest<T>(
  request: (signal: AbortSignal) => Promise<T>,
  timeoutMs = CATALOG_REQUEST_TIMEOUT_MS,
) {
  const controller = new AbortController();
  let timer: ReturnType<typeof setTimeout>;
  let cancel = () => {};

  const stop = new Promise<never>((_, reject) => {
    timer = setTimeout(() => {
      reject(new Error("The service catalogue took too long to respond."));
      controller.abort();
    }, timeoutMs);
    cancel = () => {
      reject(new Error("Catalogue request cancelled."));
      controller.abort();
    };
  });

  const promise = Promise.race([
    stop,
    Promise.resolve().then(() => {
      if (controller.signal.aborted) throw new Error("Catalogue request cancelled.");
      return request(controller.signal);
    }),
  ]).finally(() => clearTimeout(timer));

  return { promise, cancel };
}

/** Accept the existing API envelope variants; malformed responses are errors, not empty lists. */
export function extractCatalogList<T>(response: any, perPage: number) {
  const payload = response?.data?.data ?? response?.data ?? response;
  const items = payload?.products ?? payload?.items ?? payload?.results;
  if (!Array.isArray(items) || items.some((item) => !item || typeof item !== "object")) {
    throw new Error("The service catalogue returned an unexpected response.");
  }

  const pagination = payload.pagination ?? payload.meta ?? {};
  const count = Number(
    pagination.totalItems ?? pagination.total ?? pagination.count ??
    payload.total ?? response?.headers?.["x-total-count"] ?? items.length
  );
  const total = Number.isFinite(count) && count >= 0 ? count : items.length;
  const pageCount = Number(
    pagination.totalPages ?? pagination.pages ?? pagination.pageCount ??
    Math.ceil(total / perPage)
  );
  const pages = Number.isFinite(pageCount) && pageCount >= 1 ? Math.floor(pageCount) : 1;
  return { items: items as T[], total, pages };
}
