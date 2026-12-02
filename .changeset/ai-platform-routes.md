---
'@zucker-framework/ai': patch
---

Platform-neutral AI routes. `createLangChainChatModel` accepts the `openai-responses` protocol (OpenAI Responses API) and per-platform transport options: `authScheme: 'bearer'` (Bearer key on Anthropic-format endpoints), `errorFormat: 'body-code'` (HTTP 200 replies carrying `{ code, msg }` become normal HTTP errors) and `explicitStream` (send `stream: false` to platforms that stream by default); JSON replies without a Content-Type are labelled so SDKs parse them. `createPlatformFetch` exposes the same transport. New `TaskImageProvider` generates and edits images through any "submit, then poll" API described by configuration (optional base64 upload step, single task per call, bounded wait, cancellation). `HttpAsyncTaskAdapterConfig` gains an `envelope` status check and `poll.costPath`/`poll.costScale` for platform-reported cost.
