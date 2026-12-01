# Wallet App Keycloak Setup and Authentication Recovery

This guide documents the Keycloak configuration used by the wallet web app. It is
intended for contributors running the app locally against Greenstand development
services.

## Services and environments

The web app can run locally while using remote development services:

| Service | Local development value |
| --- | --- |
| Wallet web app | `http://localhost:3000` |
| User API | `http://localhost:8080` (when running locally) |
| Keycloak base URL | `https://dev-k8s.treetracker.org/keycloak` |
| Keycloak realm | `treetracker` |
| Wallet API | `https://dev-k8s.treetracker.org/wallet/keycloak` |

The wallet API's Keycloak configuration is documented separately in
[`treetracker-wallet-api/docs/keycloak-authentication.md`](https://github.com/Greenstand/treetracker-wallet-api/blob/keycloak/docs/keycloak-authentication.md).

## Web environment configuration

Create the web app environment file from the committed template:

```bash
cp apps/web/.env.example apps/web/.env
```

The important browser settings are:

```dotenv
NEXT_PUBLIC_TREETRACKER_USER_API=http://localhost:8080
NEXT_PUBLIC_ENV=development
NEXT_PUBLIC_BASE_URL=http://localhost:3000

NEXT_PUBLIC_KEYCLOAK_URL=https://dev-k8s.treetracker.org/keycloak
NEXT_PUBLIC_KEYCLOAK_REALM=treetracker
NEXT_PUBLIC_KEYCLOAK_CLIENT_ID=treetracker-wallet-client-fe

NEXT_PUBLIC_TREETRACKER_WALLET_API=https://dev-k8s.treetracker.org/wallet/keycloak
```

The browser client is a public Keycloak client and uses PKCE. Do not add a client
secret to the web environment file.

`packages/keycloak/.env` is separate and is used by test utilities that request
service tokens. Its private values are not browser settings and must come from the
approved maintainer channel.

Do not commit passwords, client secrets, access tokens, or refresh tokens.

## Keycloak client settings

For local web development, the Keycloak client must allow this redirect URI:

```text
http://localhost:3000/auth/callback
```

The app sends users to `/auth/callback` after login and registration. The callback
page waits for Keycloak initialization, then routes authenticated users to `/home`
and unauthenticated users back to `/login`.

If the app runs on another host or port, the corresponding callback URI must be
registered in the same Keycloak realm. A redirect URI error usually means the URL,
realm, client ID, or registered callback does not match the environment.

## Login and token lifecycle

The browser integration uses `keycloak-js` with:

- PKCE using the `S256` method.
- Access and refresh tokens stored in per-tab `sessionStorage`.
- A mirrored access token in the app's existing auth atom for wallet API hooks.
- Automatic refresh through Keycloak's refresh token.
- Refresh on token expiry and when a background tab becomes visible again.
- An eight-second initialization timeout; if initialization fails, the app clears the
  local session and returns to the login route.

The app intentionally does not use Keycloak's login iframe check. Session validity is
handled through token refresh and the explicit logout flow instead.

## Logout and multiple tabs

Logging out clears the local access and refresh tokens, calls Keycloak's end-session
endpoint, and broadcasts a logout event through the `wallet-auth` `BroadcastChannel`.
Other open tabs using a browser that supports `BroadcastChannel` should clear their
session and return to login as well.

If logout appears incomplete, wait for the redirect to `/login`, close stale app
tabs, and sign in again through the intended `treetracker` realm. If it persists,
ask a maintainer to check the Keycloak session.

## Test accounts

Use a dedicated development account or register a test account in the development
`treetracker` realm when registration is enabled. Obtain test credentials from the
approved maintainer channel.

After signing in, create at least one wallet before testing wallet API features. A
valid Keycloak account without a wallet is authenticated but cannot use most wallet
routes until its first wallet is created; the API reports this as a no-wallet response
rather than a bad-login response.

## Common problems and recovery

| Symptom | Likely cause | Recovery |
| --- | --- | --- |
| `clientId missing` | Keycloak client ID is absent or the wrong env file was loaded | Confirm `NEXT_PUBLIC_KEYCLOAK_CLIENT_ID` and restart the web server |
| Invalid username or password | Wrong realm, account, or development credentials | Confirm the `treetracker` realm and request current test-account details |
| Invalid redirect URI | The callback is not registered for the current origin | Add the exact `<origin>/auth/callback` to the Keycloak client |
| Token not verified | Wrong realm, expired token, unreachable Keycloak, or issuer mismatch | Sign in again and verify the Keycloak URL and realm |
| `409` no-wallet response | The account is valid but has no wallet | Create the first wallet, then retry the operation |
| Missing role / `403` | The account lacks the role required by the API or client | Ask a maintainer to verify the account's realm/client roles |
| Login remains on a loading screen | Keycloak initialization timed out or the development service is unavailable | Check the browser network tab, verify the Keycloak URL, then reload or sign in again |

Avoid repeated login attempts while the realm or client configuration is uncertain.
Verify the environment first so the account is not unnecessarily locked.

## Running the app

From the repository root:

```bash
yarn install
yarn web:dev
```

Open `http://localhost:3000`. The first login or registration redirects to the
Keycloak-hosted page and then back to `/auth/callback`.

The local user API is only required for flows that use it. Wallet requests use the
configured development wallet API shown above.

## Related issues

- [Wallet app #934: Document Keycloak setup and wallet-app authentication recovery](https://github.com/Greenstand/treetracker-wallet-app/issues/934)
- [Wallet API #618: Document Keycloak API configuration and authentication recovery](https://github.com/Greenstand/treetracker-wallet-api/issues/618)
