const LOOPBACK_HOSTNAMES = new Set(['localhost', '127.0.0.1', '::1']);

export const expectedOriginOf = (url: string): string => {
  let parsed: URL;

  try {
    parsed = new URL(url);
  } catch {
    throw new Error(`Invalid url: "${url}" could not be parsed as a URL`);
  }

  if (parsed.protocol === 'https:') {
    return parsed.origin;
  }

  if (parsed.protocol === 'http:' && LOOPBACK_HOSTNAMES.has(parsed.hostname)) {
    return parsed.origin;
  }

  const detail = parsed.protocol === 'http:' ? ` for host "${parsed.hostname}" — http is only permitted for localhost / loopback addresses` : '';

  throw new Error(`Invalid url: scheme "${parsed.protocol}" is not allowed${detail}`);
};
