# @transak/ui-components-rn

React Native components that embed Transak UI modules in a `react-native-webview`.

Peer dependencies: `react`, `react-native`, `react-native-webview`, `expo-web-browser`.

## Revolut Pay (`TransakRevolutPay`)

```tsx
<TransakRevolutPay
  sessionId={sessionId}
  environment="PRODUCTION"
  onReady={() => {}}
  onSuccess={({ requestId }) => {}}
  onError={({ code, message }) => {}}
/>
```

How the payment works:

1. The user taps Revolut Pay. Transak creates the Revolut order and the SDK opens Revolut's universal link:
   the Revolut app if it is installed, otherwise Revolut's checkout in the phone's browser. If the link can't be
   opened, `onError` gets `REVOLUT_PAY_LINK_OPEN_FAILED`.
2. The user pays in Revolut. Revolut then opens your return URL (the session `successUrl`), which brings the
   user back to your app.
3. When your app is back in the foreground (from the return URL, or because the user switched back by hand),
   the SDK checks the payment result on the same screen: `onSuccess` when the payment succeeded, otherwise
   `onError` with the decline code.

### Partner checklist

- **Return URL (required).** Create the session with `successUrl` set to a link that opens your app, for example
  `myapp://checkout`. Transak adds a `moduleSessionId` query parameter to it, so the link must accept a query string.
- Register that link in your app: your own URL scheme (iOS `CFBundleURLTypes`, Android intent filter, or `scheme`
  in Expo's `app.json`), or a universal link / App Link your app already handles. You register your app's link, not
  Revolut's. If it isn't registered, the user pays but doesn't return to your app.
- On Android, keep `android:launchMode="singleTask"` (the Expo and React Native default) on the activity that
  handles the link.
- On iOS, when the user paid in Safari (Revolut app not installed), Safari asks "Open in <your app>?" before it
  opens a custom-scheme link. The user taps Open once.
- Keep the screen that renders `TransakRevolutPay` mounted while the user is in Revolut. Don't navigate away or
  reset the stack when the return link arrives.
- If the OS closes your app while the user is in Revolut (cold start), the SDK can't report that payment:
  `onSuccess` and `onError` don't fire. Get the result from the order status (webhook or Partner API).
- Before going live, pay with Revolut Pay on iOS and Android, with and without the Revolut app installed, and
  check that your app reopens on the checkout screen and `onSuccess` fires.

### Release notes

- 0.12.0: `TransakRevolutPay` opens the Revolut app (or the browser when the app is not installed) and
  completes the payment when the user returns to your app.
