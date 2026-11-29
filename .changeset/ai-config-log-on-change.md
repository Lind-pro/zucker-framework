---
'@zucker-framework/ai': patch
---

AIConfigService reports a scenario resolution at info level only the first time and when it changes; re-resolving the same configuration after cache expiry (for example from a readiness probe) logs at debug level.
