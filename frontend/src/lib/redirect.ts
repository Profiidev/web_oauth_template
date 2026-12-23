const BASE = 'http://localhost';

// URL parsing turns `\` into `/` and drops tabs and newlines, so `/\evil.com` would leave the site
const hasUnsafeChar = (path: string): boolean => {
  for (let i = 0; i < path.length; i += 1) {
    const code = path.charCodeAt(i);
    // 92 is `\`, below 32 and 127 are control characters
    if (code === 92 || code < 32 || code === 127) {
      return true;
    }
  }
  return false;
};

// The normalized same-origin path, or undefined if following it could leave the site.
const normalize = (path: string): string | undefined => {
  if (!path.startsWith('/') || path.startsWith('//') || hasUnsafeChar(path)) {
    return undefined;
  }

  try {
    const url = new URL(path, BASE);
    if (
      url.origin !== BASE ||
      url.pathname === '/login' ||
      url.pathname.startsWith('/login/')
    ) {
      return undefined;
    }
    return url.pathname + url.search + url.hash;
  } catch {
    return undefined;
  }
};

export const isSafeRedirectPath = (path: string): boolean =>
  normalize(path) !== undefined;

export const buildLoginUrl = (intendedPath: string): string => {
  if (isSafeRedirectPath(intendedPath)) {
    return `/login?redirect=${encodeURIComponent(intendedPath)}`;
  }

  return '/login';
};

export const getRedirectTarget = (
  searchParams: URLSearchParams,
  fallback = '/'
): string => {
  const redirect = searchParams.get('redirect');
  return (redirect && normalize(redirect)) || fallback;
};
