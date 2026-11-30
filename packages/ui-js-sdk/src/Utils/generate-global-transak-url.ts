import qs from 'query-string';
import packageJson from 'package.json';
import { validateURL, isValidURL } from 'Utils/validate-url';
import type { TransakConfig } from 'Types/sdk-config.types';

export function generateGlobalTransakUrl(configData: TransakConfig) {
  const { name: sdkName, version: sdkVersion } = packageJson;
  const { widgetUrl } = configData || {};

  if (!isValidURL(widgetUrl)) {
    throw new Error('widgetUrl is required and must be a valid URL');
  }

  const urlString = qs.stringifyUrl(
    {
      url: widgetUrl,
      query: { sdkName, sdkVersion },
    },
    { arrayFormat: 'comma' },
  );

  return validateURL(urlString);
}
