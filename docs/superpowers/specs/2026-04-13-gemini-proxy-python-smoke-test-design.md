# Gemini Proxy Python Smoke Test Design

## Goal

Add a single-file Python script at the repository root named
`test_new_gemini.py` to exercise the deployed Gemini proxy worker.

The script should:

- default to a real `generateContent` request using Gemini REST request shape
- support a `--list-models` flag for a cheaper connectivity check
- authenticate with `Authorization: Bearer <PROXY_API_TOKEN>`
- print status and formatted JSON output
- exit non-zero on HTTP or network failures

## Scope

In scope:

- one standalone Python script using only the standard library
- configurable worker URL, bearer token, model, and prompt
- direct calls to the deployed worker under Gemini REST-compatible paths

Out of scope:

- multipart upload or file API helpers
- retries, backoff, or load testing
- repository-integrated automated tests for the helper script

## Interface

The script will support:

- `--base-url`: override the worker URL
- `--token`: override `PROXY_API_TOKEN`
- `--model`: choose the model for `generateContent`
- `--prompt`: prompt text for the default request
- `--list-models`: call `/v1beta/models` instead of `generateContent`
- `--timeout`: request timeout in seconds

Environment fallback:

- `PROXY_API_TOKEN` for bearer auth
- optional base URL environment fallback is not required; CLI flag is enough

Defaults:

- base URL: `https://polaris-gemini-proxy.dpathsg.workers.dev`
- model: `gemini-2.5-flash`
- prompt: a short smoke-test prompt asking for a concise reply
- timeout: a small sensible default suitable for manual testing

## Request Shapes

Default request:

- `POST /v1beta/models/{model}:generateContent`
- JSON body:

```json
{
  "contents": [
    {
      "role": "user",
      "parts": [{ "text": "..." }]
    }
  ]
}
```

List models request:

- `GET /v1beta/models`

Headers:

- `Authorization: Bearer <token>`
- `Content-Type: application/json` for POST requests

## Error Handling

The script will:

- fail early if no token is provided via `--token` or `PROXY_API_TOKEN`
- print response status before the body
- pretty-print JSON bodies when possible
- fall back to raw text output for non-JSON error bodies
- exit with code `1` on HTTP errors or network failures

## Testing

Manual verification will cover:

1. `python3 test_new_gemini.py --list-models`
2. `python3 test_new_gemini.py`

Success means both commands can reach the worker and surface the upstream
response shape clearly enough for debugging.
