const ABSOLUTE_URL_PATTERN = /^(https?:)?\/\//i;

const withVersion = (url: string, version?: string | number | null): string => {
  if (version === undefined || version === null || version === '') {
    return url;
  }

  const [base, query = ''] = url.split('?');
  const params = new URLSearchParams(query);
  params.set('v', String(version));

  const nextQuery = params.toString();
  return nextQuery ? `${base}?${nextQuery}` : base;
};

const normalizePath = (url: string): string => {
  if (url.startsWith('/')) {
    return url;
  }

  return `/${url}`;
};

export const resolveProfileImageUrl = (
  rawUrl?: string | null,
  version?: string | number | null
): string | undefined => {
  const trimmed = rawUrl?.trim();
  if (!trimmed) {
    return undefined;
  }

  if (trimmed.startsWith('data:') || trimmed.startsWith('blob:') || ABSOLUTE_URL_PATTERN.test(trimmed)) {
    return withVersion(trimmed, version);
  }

  return withVersion(normalizePath(trimmed), version);
};

const toPathCandidate = (rawUrl: string, version?: string | number | null): string | undefined => {
  if (!ABSOLUTE_URL_PATTERN.test(rawUrl)) {
    return undefined;
  }

  try {
    const parsed = new URL(rawUrl.startsWith('//') ? `https:${rawUrl}` : rawUrl);
    if (!parsed.pathname.startsWith('/uploads/')) {
      return undefined;
    }

    return withVersion(parsed.pathname, version);
  } catch {
    return undefined;
  }
};

export const buildProfileImageCandidates = (
  rawUrl?: string | null,
  userId?: number,
  version?: string | number | null
): string[] => {
  const candidates: string[] = [];

  const primary = resolveProfileImageUrl(rawUrl, version);
  if (primary) {
    candidates.push(primary);
  }

  if (rawUrl) {
    const pathCandidate = toPathCandidate(rawUrl, version);
    if (pathCandidate) {
      candidates.push(pathCandidate);
    }
  }

  return Array.from(new Set(candidates.filter(Boolean)));
};
