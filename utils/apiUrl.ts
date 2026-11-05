/** Accept an origin, the legacy /api base, or an explicit versioned base. */
export function apiBaseUrl(value: string | undefined): string {
    const base = (value ?? '').trim().replace(/\/+$/, '');
    if (/\/api\/v\d+$/.test(base)) return base;
    if (base.endsWith('/api')) return `${base}/v1`;
    return `${base}/api/v1`;
}
