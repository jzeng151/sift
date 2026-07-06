# Debugging Gmail Sync 502

## Summary

The browser showed `Request failed: 502` when clicking `Sync`.

The immediate error was:

```text
POST http://localhost:5174/api/gmail/sync 502 (Bad Gateway)
```

That `502` came from the Vite dev proxy. The backend was dropping the sync request before returning a JSON response.

## Root Cause

`nodemon` was watching too many files.

The backend dev script was:

```json
"dev": "nodemon src/server.js"
```

By default, `nodemon` watched files including JSON. During sync, the backend writes local state to:

```text
backend/data/store.json
```

That write changed a watched JSON file. `nodemon` restarted the backend while the `/api/gmail/sync` request was still running. The HTTP connection was cut off mid-request, so:

1. The direct backend request returned an empty reply.
2. Vite's proxy saw the backend connection fail.
3. The browser received `502 Bad Gateway`.

## Fix

Limit `nodemon` to source files only:

```json
"dev": "nodemon --watch src src/server.js"
```

Now writes to `backend/data/store.json` do not restart the backend.

## Debugging Process

### 1. Initial symptom: `Failed to fetch`

The first browser error was generic:

```text
Failed to fetch
```

That can mean several things:

- backend is not running
- CORS rejected the request
- browser cannot reach the host or port
- backend closed the connection
- frontend is calling the wrong API URL

So the first step was to test each API route directly with `curl`.

### 2. Verified OAuth and basic API state

These routes worked:

```text
GET /api/health
GET /api/auth/status
GET /api/dashboard
```

`/api/auth/status` returned:

```json
{"connected":true}
```

That proved:

- Google OAuth had completed.
- Tokens were stored.
- The backend could serve normal requests.
- The dashboard endpoint was not the failing request.

### 3. Removed browser/backend host mismatch

The frontend originally called the backend directly at `localhost` or `127.0.0.1`.

That caused confusing local-network failures, including:

```text
ERR_CONNECTION_REFUSED
```

The frontend was changed to use same-origin API calls:

```js
const API_BASE = import.meta.env.VITE_API_BASE || '';
```

And Vite was configured to proxy `/api` to the backend:

```js
export default defineConfig({
  server: {
    proxy: {
      '/api': 'http://127.0.0.1:4000'
    }
  }
});
```

That made browser requests go to:

```text
http://localhost:5174/api/...
```

instead of calling:

```text
http://127.0.0.1:4000/api/...
```

This did not fix sync, but it made the failure clearer.

### 4. Reproduced the sync failure directly

Calling sync directly against the backend showed an empty reply:

```text
POST http://127.0.0.1:4000/api/gmail/sync
```

The response did not contain JSON. The connection closed.

That meant the problem was not React and not the Vite proxy. The backend request was being interrupted.

### 5. Ran a temporary backend and watched logs

A temporary backend was started on another port:

```bash
PORT=4102 npm run dev --workspace backend
```

Then sync was called:

```bash
curl -X POST -H 'Content-Type: application/json' -d '{}' \
  http://127.0.0.1:4102/api/gmail/sync
```

The backend log showed:

```text
[nodemon] restarting due to changes...
```

That happened during sync, which writes `backend/data/store.json`.

This identified the actual root cause.

### 6. Verified the fix

After changing the dev script to watch only `src`, the temporary backend showed:

```text
[nodemon] watching path(s): src/**/*
```

Then the same sync request returned:

```text
HTTP/1.1 200 OK
```

The backend no longer restarted when `store.json` changed.

## Key Lesson

The browser's `502` was not the real bug. It was a symptom of the dev server proxy losing its backend connection.

The actual bug was a development watcher restarting the backend whenever the app persisted sync data.

When debugging errors like this, test from the outside inward:

1. Browser request.
2. Dev proxy request.
3. Direct backend request.
4. Backend logs.
5. File watchers and side effects.

