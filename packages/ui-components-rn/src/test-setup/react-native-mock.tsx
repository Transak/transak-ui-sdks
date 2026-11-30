type UrlListener = (event: { url: string }) => void;

const urlListeners = new Set<UrlListener>();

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
