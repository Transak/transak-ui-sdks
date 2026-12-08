# @transak/ui-components

Browser SDK that embeds Transak UI modules in an iframe.

## Revolut Pay (`createTransakRevolutPay`)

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
| `INVALID_OPTIONS`                  | An option is missing or wrong, or the container isn't found.            | Fix the options or the container.                                           |
| `INVALID_STATE`                    | `mount` was called while already mounted.                               | Call `unmount` first.                                                       |
| `IFRAME_LOAD_FAILED`               | The Transak module didn't load in time.                                 | Check the network and your CSP, then mount again.                           |
| Any other code                     | An API error passed through, for example `PLATFORM_ERROR`.              | Show a general error and let the user try again.                            |

New codes may be added, so handle unknown codes with a default.
