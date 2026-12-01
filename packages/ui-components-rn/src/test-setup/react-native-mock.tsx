type UrlListener = (event: { url: string }) => void;

type AppStateListener = (status: string) => void;

const urlListeners = new Set<UrlListener>();
const appStateListeners = new Set<AppStateListener>();

export const Linking = {
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  openURL: (_url: string): Promise<void> => Promise.resolve(),
  addEventListener: (_type: 'url', listener: UrlListener) => {
    urlListeners.add(listener);

    return {
      remove: () => {
        urlListeners.delete(listener);
      },
    };
  },
};

// Test helper: simulate an inbound deeplink reaching the app.
export const emitUrl = (url: string): void => {
  urlListeners.forEach((listener) => listener({ url }));
};

export const AppState = {
  addEventListener: (_type: 'change', listener: AppStateListener) => {
    appStateListeners.add(listener);

    return {
      remove: () => {
        appStateListeners.delete(listener);
      },
    };
  },
};

export const emitAppState = (status: string): void => {
  appStateListeners.forEach((listener) => listener(status));
};

export const listenerCounts = () => ({ url: urlListeners.size, appState: appStateListeners.size });
