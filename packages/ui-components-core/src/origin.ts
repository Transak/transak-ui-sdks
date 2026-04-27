const LOOPBACK_HOSTNAMES = new Set(["localhost", "127.0.0.1", "::1"]);

export const expectedOriginOf = (uiModuleUrl: string): string => {
  let url: URL;

  try {
    url = new URL(uiModuleUrl);
  } catch {
    throw new Error(
      `Invalid uiModuleUrl: "${uiModuleUrl}" could not be parsed as a URL`,
    );
  }

  if (url.protocol === "https:") {
    return url.origin;
  }

  if (url.protocol === "http:" && LOOPBACK_HOSTNAMES.has(url.hostname)) {
    return url.origin;
  }

  const detail =
    url.protocol === "http:"
      ? ` for host "${url.hostname}" — http is only permitted for localhost / loopback addresses`
      : "";

  throw new Error(
    `Invalid uiModuleUrl: scheme "${url.protocol}" is not allowed${detail}`,
  );
};
