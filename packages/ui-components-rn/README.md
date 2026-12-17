# @transak/ui-components-rn

React Native components that embed Transak UI modules in a `react-native-webview`.

Peer dependencies: `react`, `react-native`, `react-native-webview`, `expo-web-browser`.

Google Pay on Android needs `react-native-webview` 13.15.0 or later.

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

### Error codes

`onError` gets `{ code, message }`. `code` is one of:

| Code                               | Meaning                                                                 | Partner action                                                              |
| ---------------------------------- | ----------------------------------------------------------------------- | --------------------------------------------------------------------------- |
| `PAYMENT_CANCELLED`                | The user cancelled the payment.                                         | Let the user try again.                                                     |
| `PAYMENT_AUTHENTICATION_CANCELLED` | The user cancelled the authentication step in Revolut.                  | Let the user try again.                                                     |
| `PAYMENT_AUTHENTICATION_REJECTED`  | Revolut couldn't verify the user.                                       | Let the user try again or pay another way.                                  |
| `PAYMENT_BALANCE_INSUFFICIENT`     | The Revolut account doesn't have enough money.                          | Ask the user to top up or pay another way.                                  |
| `PAYMENT_ACCOUNT_LIMIT_EXCEEDED`   | The Revolut account has reached its spending limit.                     | Ask the user to pay another way.                                            |
| `PAYMENT_RESTRICTED`               | Revolut doesn't allow this payment for the account.                     | Ask the user to pay another way.                                            |
| `PAYMENT_AMOUNT_INVALID`           | Revolut didn't accept the amount.                                       | Ask the user to change the amount.                                          |
| `PAYMENT_NAME_MISMATCH`            | The name on the Revolut account isn't the user's verified name.         | Ask the user to pay from their own Revolut account.                         |
| `PAYMENT_DATE_OF_BIRTH_MISMATCH`   | The date of birth on the Revolut account isn't the user's verified one. | Ask the user to pay from their own Revolut account.                         |
| `PAYMENT_REJECTED`                 | Revolut rejected the payment after its checks.                          | Ask the user to pay another way.                                            |
| `PAYMENT_DECLINED`                 | Revolut declined the payment.                                           | Let the user try again or pay another way.                                  |
| `CONFIG_LOAD_FAILED`               | The Revolut Pay button couldn't load.                                   | Mount it again, or create a new session.                                    |
| `PAYMENT_CAPTURE_FAILED`           | Transak couldn't complete or confirm the payment.                       | Check the order status (webhook or Partner API) before the user pays again. |
| `REVOLUT_PAY_LINK_OPEN_FAILED`     | The phone couldn't open the Revolut link.                               | Let the user try again or pay another way.                                  |
| Any other code                     | An API error passed through, for example `PLATFORM_ERROR`.              | Show a general error and let the user try again.                            |

New codes may be added, so handle unknown codes with a default.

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

- 0.12.3: `TransakGooglePay` enables the Payment Request API on Android (needs `react-native-webview` 13.15.0 or later).
- 0.12.2: `onError` codes are typed (`RevolutPayErrorCode`) and listed under Error codes.
- 0.12.0: `TransakRevolutPay` opens the Revolut app (or the browser when the app is not installed) and
  completes the payment when the user returns to your app.
