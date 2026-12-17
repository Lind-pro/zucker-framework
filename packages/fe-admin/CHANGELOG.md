# @zucker-framework/fe-admin

## 1.0.34

### Patch Changes

- @zucker-framework/fe-auth@1.0.34
  - @zucker-framework/fe-http-client@1.0.34
  - @zucker-framework/fe-permission@1.0.34
  - @zucker-framework/fe-storage@1.0.34
  - @zucker-framework/fe-types@1.0.34

## 1.0.33

### Patch Changes

- @zucker-framework/fe-auth@1.0.33
  - @zucker-framework/fe-http-client@1.0.33
  - @zucker-framework/fe-permission@1.0.33
  - @zucker-framework/fe-storage@1.0.33
  - @zucker-framework/fe-types@1.0.33

## 1.0.32

### Patch Changes

- @zucker-framework/fe-auth@1.0.32
  - @zucker-framework/fe-http-client@1.0.32
  - @zucker-framework/fe-permission@1.0.32
  - @zucker-framework/fe-storage@1.0.32
  - @zucker-framework/fe-types@1.0.32

## 1.0.31

### Patch Changes

- @zucker-framework/fe-auth@1.0.31
  - @zucker-framework/fe-http-client@1.0.31
  - @zucker-framework/fe-permission@1.0.31
  - @zucker-framework/fe-storage@1.0.31
  - @zucker-framework/fe-types@1.0.31

## 1.0.30

### Patch Changes

- @zucker-framework/fe-auth@1.0.30
  - @zucker-framework/fe-http-client@1.0.30
  - @zucker-framework/fe-permission@1.0.30
  - @zucker-framework/fe-storage@1.0.30
  - @zucker-framework/fe-types@1.0.30

## 1.0.29

### Patch Changes

- @zucker-framework/fe-auth@1.0.29
  - @zucker-framework/fe-http-client@1.0.29
  - @zucker-framework/fe-permission@1.0.29
  - @zucker-framework/fe-storage@1.0.29
  - @zucker-framework/fe-types@1.0.29

## 1.0.28

### Patch Changes

- @zucker-framework/fe-auth@1.0.28
  - @zucker-framework/fe-http-client@1.0.28
  - @zucker-framework/fe-permission@1.0.28
  - @zucker-framework/fe-storage@1.0.28
  - @zucker-framework/fe-types@1.0.28

## 1.0.27

### Patch Changes

- @zucker-framework/fe-auth@1.0.27
  - @zucker-framework/fe-http-client@1.0.27
  - @zucker-framework/fe-permission@1.0.27
  - @zucker-framework/fe-storage@1.0.27
  - @zucker-framework/fe-types@1.0.27

## 1.0.26

### Patch Changes

- @zucker-framework/fe-auth@1.0.26
  - @zucker-framework/fe-http-client@1.0.26
  - @zucker-framework/fe-permission@1.0.26
  - @zucker-framework/fe-storage@1.0.26
  - @zucker-framework/fe-types@1.0.26

## 1.0.25

### Patch Changes

- @zucker-framework/fe-auth@1.0.25
  - @zucker-framework/fe-http-client@1.0.25
  - @zucker-framework/fe-permission@1.0.25
  - @zucker-framework/fe-storage@1.0.25
  - @zucker-framework/fe-types@1.0.25

## 1.0.24

### Patch Changes

- @zucker-framework/fe-auth@1.0.24
  - @zucker-framework/fe-http-client@1.0.24
  - @zucker-framework/fe-permission@1.0.24
  - @zucker-framework/fe-storage@1.0.24
  - @zucker-framework/fe-types@1.0.24

## 1.0.23

### Patch Changes

- e7c1b6e: Bind HTTP retries and cookie-session restoration to the originating session. Add the
  optional HttpClientConfig.sessionKey callback and wire the admin consumer to its existing
  identity policy. Cookie clients without a stable key conservatively cancel ambiguous
  credential changes; retain request abort scopes for prompt cancellation.

  Release Observable subscriptions and tracing spans on completion, failure and cancellation.
  Dispose late network/datasource creations after lifecycle changes, roll back partially
  started rule triggers, bind provider disposables to their registration, stream local upload
  chunks with backpressure, preserve valid zero aggregations and cap all HybridCache L1 writes.

  Network shutdown now waits for pending provider operations; providers must bound their I/O.
  HybridCache L1 caps must be finite and non-negative; zero disables L1 population. Correct
  legacy test typing without changing runtime exports or weakening assertions.

- Updated dependencies [e7c1b6e]
- Updated dependencies [e7c1b6e]
  - @zucker-framework/fe-http-client@1.0.23
  - @zucker-framework/fe-auth@1.0.23
  - @zucker-framework/fe-permission@1.0.23
  - @zucker-framework/fe-storage@1.0.23
  - @zucker-framework/fe-types@1.0.23

## 1.0.22

### Patch Changes

- aee88b9: Sign-in identifier options for the back-office account host. Defaults keep the 1.0.21 behaviour.

  - back-office/accounts: `BackOfficeAccountsModule.forRoot({ login: { identifier } })` with
    `'username'` (default, body `{username, password}`), `'email'` (`{email, password}`; trimmed,
    lower-cased address matched against the stored normalized `users.email`, an address on several rows
    signs nobody in) or `'username-or-email'` (`{login, password}`; an exact username wins). Every miss
    (unknown, malformed, ambiguous, password-less, disabled, unverified) answers the same 401 after one
    hash comparison; the `login`/`login-account` budgets key on the normalized identifier. Deletion cancel
    takes the same field and deletion confirmation also accepts the address with an e-mail identifier.
    New `AccountService.verifyLoginPassword` / `findLoginAccount`, `ACCOUNT_LOGIN_IDENTIFIER_FIELDS`,
    `AccountLoginIdentifier`; `loginAccountKey(body, identifier?)`.
  - back-office/accounts: `signup: { typeId }` (default `'member'`) for accounts created by register and
    OAuth sign-up.
  - fe-auth: `loginIdentifierInput(identifier)` and `loginRequestBody(identifier, value, password)`.
  - fe-admin: `login.identifier` selects the sign-in label, input type and request field.

- Updated dependencies [aee88b9]
  - @zucker-framework/fe-auth@1.0.22
  - @zucker-framework/fe-permission@1.0.22
  - @zucker-framework/fe-http-client@1.0.22
  - @zucker-framework/fe-storage@1.0.22
  - @zucker-framework/fe-types@1.0.22

## 1.0.21

### Patch Changes

- 305f24b: Back office server hosts (1.0.21). All changes are additive for existing consumers.

  - back-office (new package; needs an initial maintainer publication and its own npm trusted-publisher
    binding before automatic publication): server half of the back office, composed by version.
    Subpaths `/accounts` (`/authorize/*` accounts, sessions, two-factor, OAuth, API keys, deletion,
    avatar, rate limits, bootstrap utilities), `/subscriptions` (plans, entitlements, user
    subscriptions, quota stores, per-resource charges, plan payment write-back and full-refund
    revocation), `/billing` (orders, provider webhooks, subscriptions, refunds incl. plan orders,
    plans-only mode, order recovery), `/management` (management read models and log lists), `/mail`
    (transports, SMTP presets, template catalog, transactional and account mail) and `/settings`
    (encrypted connection settings, hot apply, environment-pinned fields, policies). Model and table
    names, field maps and every optional feature are options.
  - auth (**security behaviour change**): refresh-token reuse detection. Presenting an already rotated
    refresh token revokes its persistent session (`PersistentSessionRefreshTokenStore.reused`), killing the
    successor refresh token and the session's access tokens; a reuse within 10 s of the last rotation is
    only rejected (lost-response retries), and losing a concurrent rotation is not treated as reuse.
    `RefreshTokenOptions.reuseDetection: false` restores the previous behaviour. Rotation now also stamps
    the session's `lastActiveAt`.
  - auth: `UserService.addUser(data, { passwordless, transaction })` creates accounts without a password
    credential and inside a caller-owned transaction; the created-user event is published after commit.
  - payment: `SubscriptionAssignmentService.revokePayment({ userId, reference })` revokes or shortens the
    term a fully refunded payment defined.
  - admin: one log list contract (`parseLogRecordsQuery`, `listLogRecords`, `projectLogRecord`) shared by
    the log controller factories, the back-office management host and fe-admin; `USER_FILTER` accepts
    an exact `typeId`.
  - fe-admin: `plans.presets`, `users.typeOptions`, `users.passwordReset`, users status/type filters,
    `session.reloadOnFocus`, `login.forgotPasswordHref`, `UserPicker` (searchable account picker, used by
    subscription assignment), environment-pinned connection fields shown read-only, parameterized
    `extraPages` paths.
  - back-office/subscriptions: plan assignments take a shared plan lock and plan deletes an exclusive one
    (`locks.plan`, default PostgreSQL advisory locks), so a delete cannot orphan a term without a database
    foreign key. back-office/billing: plans-only mode (`credits: null`) requires `lockAccount`.
    back-office/mail: the verification-code template is a default built-in while the account mailer is on;
    code mail failures are 503.
  - storage: `WEBDAV_STORAGE_CONNECTION_DESCRIPTOR` and `webDavOptionsFromConnection`.
  - common: `TransformInterceptor` passes raw responses through unchanged (`StreamableFile`, `@Sse()`,
    new `@RawResponse()`, a declared or already set non-JSON `Content-Type` such as Prometheus metrics).
  - cli: `zucker add back-office`; the bundled server template now composes `@zucker-framework/back-office`.

- @zucker-framework/fe-auth@1.0.21
  - @zucker-framework/fe-http-client@1.0.21
  - @zucker-framework/fe-permission@1.0.21
  - @zucker-framework/fe-storage@1.0.21
  - @zucker-framework/fe-types@1.0.21

## 1.0.20

### Patch Changes

- f21f444: Account growth and security (phase 3): two-factor sign-in, role expiry, OAuth popups, promotions,
  streamed S3 uploads and the back-office pieces for them.

  **BREAKING (D19) — auth:** `@Permissions(['a', 'b'])` (an array) now throws a `TypeError` when the
  class is loaded; write `@Permissions('a', 'b')`. The array form was never enforced correctly: it
  stored `[['a','b']]` and every request failed the permission check. Same for
  `@Authorize({ permissions })` with nested arrays, blank or non-string codes. `@Permissions()` (any
  signed-in user) is unchanged. Consumers must grep for `@Permissions([` before upgrading.

  - auth: TOTP helpers (`generateTotpSecret`, `totpProvisioningUri`, recovery codes and hashing) and
    `TotpValidator.verifyOnce(userId, code, secret?)`. Verification is serialised per user, so concurrent
    submissions of one code accept it once and concurrent wrong guesses cannot all pass the lockout
    check; `TwoFactorStateStore.advanceCounter` (optional) is an atomic compare-and-set of the last used
    step for shared stores; `isLockedOut` / `recordFailedAttempt` let other factors (recovery codes)
    share the lockout. Opt-in role expiry: `ZuckerAuthModule.forRoot({ roleAssignments: { expiry: true } })`
    (requires `userRoles.expiresAt`); expired links grant nothing to permissions, role dimension, menus
    and hierarchy, and the permission cache never outlives the earliest expiry.
  - admin: `GET/PUT /users/:id/roles` carry per-role `expiries` when role expiry is on (400 otherwise).
  - fe-admin: two-factor step on the login page (`AdminTwoFactorRequiredError`, `loginTwoFactor`), role
    expiry dates in the role dialog, an optional "Reset 2FA" action (`users.twoFactorResetPath`), and the
    order ledger shows the amount charged, the discount and the list price.
  - fe-auth: `openOAuthPopup` / `claimOAuthPopup` (BroadcastChannel; `blocked` falls back to redirect).
  - fe-types: `PublicBillingCheckoutPolicy.promoCodes: 'none' | 'alias'`, `UserRoleExpiries`,
    `UserRolesResponse.expiries`.
  - payment: server-frozen promotions on hosted checkout (`HostedCheckoutOffer.promotion`,
    `checkoutPayable`, `snapshotPromotion`; provider subtotal, discount and reference are verified, and
    a discount on an order without a promotion fails). Codes that bring the total to zero are refused;
    subscriptions are discounted on the first invoice only (`initialMoney`). Stripe applies each
    promotion as a per-session, single-use, `once` coupon with the server-computed fixed `amount_off`
    (never a percentage), so Stripe's total always equals the frozen payable; the frozen provider code
    travels in session metadata (`zucker_promotion_code`, now a reserved metadata key) and is reported
    back as the discount reference. Without the `coupons` API on the client, promotions are refused.
    Stripe sessions with an empty `discounts` list report the reference as unknown (amounts are still
    verified). PayPal and Creem refuse promotions.
  - storage: `S3FileManager.uploadStream` uploads in multipart parts (`partSize`, default 8 MiB,
    5 MiB–5 GiB, one part in memory, aborted on failure) instead of buffering the whole object.

  Server, web and admin templates (copied by `zucker create`, not versioned): two-factor sign-in and
  setup with a local QR code, magic links (off by default), account deletion with a 7-day grace period
  and per-feature erase contributors, staff 2FA reset, in-app notifications, feedback, promotions,
  referrals (off by default), operations insights, streamed private-file downloads with an orphan
  sweeper, and a test-only fake payment provider (`BILLING_TEST_FAKE_PROVIDER`, refused in
  production). Migrations `20261111010000`…`20261111090000` are additive; the last adds indexes with
  plain `CREATE INDEX` (run during a quiet period on large tables). The Prisma schema now declares the
  billing refund relations and index names that the migrations already created, so
  `prisma migrate diff` is empty for the whole database.

- Frontend packages, CLI and the bundled admin/web templates (review fixes).

  **fe-form**
  - `DynamicForm` accepts `httpGet` (authenticated fetcher) and `definitionBasePath` for `formId` mode. The definition endpoint requires `JwtAuthGuard` + `form:query`, so pass e.g. a fe-http-client `get`; the default `fetch` now sends same-origin credentials. The `{ status, code, message, result }` envelope is unwrapped and a malformed payload becomes a load error instead of a render crash. `formId` is URL-encoded, stale responses are ignored, and an inline `httpGet` no longer triggers a refetch on every render.
  - Validators read the server parameter names (`min`, `max`, `pattern`) and still accept the legacy `value`. An invalid or missing pattern/limit skips that rule instead of throwing during render or accepting everything.
  - `onFinish` receives values in the server's shapes: JSON → object, ARRAY → array typed by `elementType` (ARRAY fields are now a tag input), DATE → `YYYY-MM-DD`, DATETIME → ISO string, FILE → the result of the new `uploadFile(file, field)` prop (raw `File` objects without it; previously antd `UploadFile` objects). **Behaviour change:** callers that parsed the JSON text or read `UploadFile` objects themselves must drop that step.
  - `field.defaultValue` seeds the form (caller `initialValues` win). `layout.labelPosition` (server spelling) is supported next to `labelAlign`; invalid `columns` fall back to one column. Remote ENUM options handle failures (`optionsLoadFailedText` message) and ignore stale loads.
  - JSON fields accept only a JSON object or array (the server checks `typeof === 'object'`); invalid JSON reaching submit (for example from a custom renderer without the validator) is shown as a field error instead of an unhandled rejection, and `onFinish` is not called. ARRAY options keep their declared number/boolean value when no `elementType` is set.
  - New exports: `normalizeFormValues`, `definitionInitialValues`, `unwrapFormDefinition`, `compilePattern`, `FormValueError`, `parseJsonFieldText` and their types.

  **fe-analytics**
  - **Behaviour change:** `referrer` drops the query string and fragment by default (`referrerPolicy: 'origin-path'`). Use `referrerPolicy: 'full'` for the old value, or `'origin'` / `'none'`. `sanitizeReferrer` is exported.
  - Same-origin beacons are sent as an `application/json` Blob so JSON-only body parsers accept them; cross-origin beacons stay `text/plain` to avoid a CORS preflight.

  **fe-admin**
  - Post-login redirect also rejects control characters (`/\t/evil.com`).
  - A new filter or new `deps` clears the previous rows, so a failed load can no longer show actionable rows of another query.
  - Clickable rows expose a named "Open record" button (visible on focus) instead of a focusable `<tr>`/`role="button"` `<dl>`; pointer row clicks are unchanged.
  - `ResourceTable` takes `pageSizeOptions`; a single option hides the page-size selector.
  - Subscriptions: clearing an end date sends `endDate: null` (the server rejects it with a clear message) instead of silently keeping the stored date. AI models: clearing a stored temperature/max tokens sends `null`, which the catalog accepts; changing the provider or Base URL requires re-entering the API key in the form (the catalog would otherwise reject the save with 400).

  **cli**
  - `zucker add` installs the framework package and its Nest peers at the versions from the CLI's release catalog, exits non-zero when the install fails, and rejects prototype keys such as `constructor`.
  - **Behaviour change:** `zucker ext` only runs from a framework source checkout (it never reads `node_modules/templates`), `sync-server` refuses to overwrite files without the AUTO-GENERATED banner, and `create` validates options (`#rrggbb` colours, single-line bounded text) and escapes substitutions per file type (JSON/JS string escaping, HTML entities); non-text files are copied unchanged.
  - `zucker doctor` prints only the length of `JWT_SECRET`, checks `.env` (or `.env.local`) and requires Node >= 22.12.0 like `engines`.
  - `zucker ai status` and `smoke` no longer run schema DDL; only `store init`, `login` and `profile import` do. A missing table yields a hint to run `zucker ai store init`.
  - `init --template server` only uses `templates/server` from a real framework checkout.

  **templates (bundled by the CLI)**
  - web: baseline security headers on every route (`frame-ancestors 'none'`/`X-Frame-Options: DENY`, `nosniff`, `Referrer-Policy`, `Permissions-Policy`, `base-uri`/`object-src` CSP, HSTS in production). The layout forwards an `x-nonce` request header to SiteAnalytics/SiteConnections for consumers adding a strict CSP. Layout reads run concurrently and site settings time out after 3 s (was 8 s + 3 s sequentially). Download object URLs are revoked after 60 s.
  - admin: the content table is locked to the API's fixed page size of 20; the form-definition list drops the nonexistent "Updated" column (the `name$like` filter relies on the FormController fix in `@zucker-framework/admin`).

- 5280170: Launch baseline (phase 1): plans that grant credits, admin-editable credit packs, product policies,
  transactional mail, block-based landing pages and a `zucker create` workspace.

  **BREAKING: `GET /billing/plans` returns an object instead of an array.** The public catalog is now
  `{ plans, packs, checkout }`: `plans` is the former array (each price gains `credits` and
  `creditExpiry` (`'period'`, days or `null`), plans gain `featured`, `badge`, `highlights` and, for a
  signed-in caller, `current`); `packs` lists purchasable credit packs; `checkout` is
  `{ defaultProvider, allowProviderChoice }`. Migration: read `response.plans` where the array was used.
  A request with a valid bearer token is answered `private, no-store`; an invalid token is treated as
  anonymous. `GET /billing/currencies` is new.

  **New projects default to English.** `zucker create <name> [--locale en|zh]` (and
  `pnpm create @zucker-framework/app <name>`) chooses the default routed locale at creation time;
  the default is `en` and both locales always ship. Existing projects keep their configured locale.

  - payment / fe-types / fe-admin: plan prices carry `credits` and `creditExpiry`; plan presentation
    fields and translations (`nameI18n`, `descriptionI18n`, `badgeI18n`, `highlightsI18n`). New
    `CreditPackCatalogService`, `validateCreditPackWrite` and offer ids `plan:<id>:<interval>:<CUR>` /
    `pack:<id>:<CUR>`. fe-admin adds the Credit packs page (`/credit-packs`, `plans:*` permissions) and
    connection apply-mode badges (hot / restart).
  - credit: `consumeOrder: 'expiry_first'` draws the soonest-expiring lots first (never-expiring last);
    the default stays `'fifo'`.
  - fe-site: site documents version 2 (validator accepts v1 and v2, returns v2) with hero variants,
    logo cloud, stats, steps, testimonials, showcase, pricing, newsletter, blog list, changelog and
    media blocks; every href and image is re-checked with `safeSiteHref`.
  - fe-blocks (new): fetch-free React Server Component renderer (`BlockRenderer`) and theme registry
    (`defineTheme`, `resolveThemeBlock`, `--zb-*` tokens) for validated site documents.
  - core: `classifyAddress`, `resolvePublicAddress`, `assertPublicOutboundUrl`, `createPinnedLookup`,
    `pinnedFetch` and `createPublicFetch` (DNS-pinned, public addresses only, no redirects). The rule
    engine HTTP action uses the same implementation; its behaviour is unchanged.
  - cli / create-app (new): `zucker create` generates a pnpm workspace (`apps/server`, `apps/web`,
    `apps/admin`), Dockerfiles, Docker Compose (PostgreSQL, Redis, MinIO, Mailpit, one-shot
    migrations) and one root `.env` with generated secrets. `zucker doctor` checks key lengths,
    origins, database reachability and migration state.
  - notification: `EmailProvider` no longer attempts SMTP AUTH when user and password are both empty
    (local catchers and IP-allowlisted relays).
  - logging: persisted log values replace U+0000 (PostgreSQL rejects it in text/jsonb, which dropped
    the whole log row).

  Server template (copied by `zucker create` / `zucker init`, not versioned): hot-applied product
  policies (`account`, `billing`) with an admin Policies page; registration switch, optional email
  verification, initial role and welcome credits granted once (in the sign-up transaction, or a retry
  task committed with it); sign-up acquisition data; Resend or SMTP for account and transactional
  mail with editable templates and purchase receipts; `changelog` content kind, file-backed starter
  content (published by `pnpm account:admin`), signed Web cache revalidation; remote file imports
  through `createPublicFetch`; payment callbacks that fail verification answer 400. New scripts
  `pnpm account:role` and `pnpm content:seed`. Run `prisma migrate deploy`: the migrations are
  additive (plan credits and credit packs, account acquisition, changelog kind, starter-data markers
  and the new starter menus).

- 1696a82: Platform hardening (phase 4): every connection profile applies without a restart, payment credentials
  are kept per revision, and generated projects ship assistant skills. All changes are additive.

  - config: new subpath `@zucker-framework/config/connections` with the connection-profile machinery
    (`defineConnectionProfile`, `composeConnectionProfiles`, field validation, the
    endpoint-follows-secret rule), `ConnectionProfileStore` (advisory lock, revision compare-and-swap,
    same-transaction audit callback, encrypted revision archive in `connection_profile_revisions`,
    `deleteRevisions` that never deletes the current revision), `ConnectionRuntime` (`environment`,
    `liveEnvironment`, `environmentAt`, `revisions`, `currentRevision`) and `RuntimeProviderSlot`
    (`ttl` or `strict` freshness, leased instances disposed after their last user, a failed build keeps
    the previous instance). The package root export is unchanged.
  - payment: `HostedCheckoutOptions.providers` also accepts a resolver (`ids`, `current`, `forOrder`,
    `webhookCandidates`, at most 8 candidates, own account only); the service captures one adapter per
    operation, and a verified webhook can never settle an order of another account scope. The existing
    array form behaves as before. `staticHostedCheckoutProviders` is exported. Orders may carry a
    `configRevision`.
  - auth, notification, storage, ai, payment: plain-data connection descriptors
    (`connection-descriptor.ts`, one export each) with stable ids, environment keys and label keys; no
    new dependency.
  - cli: project-template bundles carry an optional `skills` field; `create` and `init` install the
    bundled skills (brand quick-start, page builder, feature builder, provider setup, deploy checklist)
    into `.agents/skills` with `.claude/skills` links, never overwriting, never following links out of the
    project, and only warning when a directory is unwritable. New exports `installConsumerAgentSkills`,
    `validateConsumerSkills` and `CONSUMER_SKILL_LIMITS` in `@zucker-framework/cli/agent-instructions`.
  - fe-admin: the Connections page shows per-profile apply errors (`applyError`), the retained revision
    count and the payment hot-apply notice, and asks for confirmation before a private-storage location
    change (409 `DATA_LOCATION_CHANGE_UNACKNOWLEDGED`), resending with `acknowledgeDataLocationChange`.

  Templates (not published packages): payment, sign-in, mail, delivery, storage and AI profiles are
  `applyMode: 'hot'`. New payment orders record `payment-<id>@<revision>` and use the current revision;
  existing orders, subscriptions and refunds use the newest retained revision of their own account (D12).
  Superseded payment revisions are purged only by an operator, older than
  `CONNECTION_REVISION_RETENTION_DAYS` (default and minimum 400; D13). A storage location change while files
  exist needs explicit acknowledgement (D14). New migration `20261112010000_connection_revisions` (it
  archives the current revision of each saved profile at start-up). New server script `content:check`.
  Dockerfiles accept an optional `NPM_REGISTRY` build argument (default unchanged).

  Generated workspace fixes found by the packed-artefact launch acceptance (`pnpm acceptance:launch`):
  - The compose stack could not start: MinIO no longer publishes pullable community images, and production
    refused the internal `http://minio:9000` endpoint. Storage is now SeaweedFS (`chrislusf/seaweedfs:4.01`,
    service still named `minio`, same `MINIO_*`/`FILES_S3_*` keys, app account limited to its bucket), and
    `FILES_S3_INTERNAL_HTTP=true` (environment only) allows plain http to a single-label private host.
  - CMS publish revalidation now reaches Web inside compose (`REVALIDATE_URL=http://web:3000`, and the web
    container receives `REVALIDATE_SECRET`); before, published pages stayed stale for the cache lifetime.
  - `pnpm setup:admin` seeds two example plans and one example credit pack (not purchasable until a
    provider price is added) when `BILLING_CATALOG_JSON` has no offers.

- Updated dependencies [f21f444]
- Updated dependencies [a8ca9ef]
- Updated dependencies
- Updated dependencies
- Updated dependencies [5280170]
  - @zucker-framework/fe-auth@1.0.20
  - @zucker-framework/fe-types@1.0.20
  - @zucker-framework/fe-http-client@1.0.20
  - @zucker-framework/fe-permission@1.0.20
  - @zucker-framework/fe-storage@1.0.20

## 1.0.19

### Patch Changes

- @zucker-framework/fe-auth@1.0.19
  - @zucker-framework/fe-http-client@1.0.19
  - @zucker-framework/fe-permission@1.0.19
  - @zucker-framework/fe-storage@1.0.19
  - @zucker-framework/fe-types@1.0.19

## 1.0.18

### Patch Changes

- Shared back office (docs/back-office-rfc.md): plans, user subscriptions, entitlements, quota and mail
  administration, and the first release of `@zucker-framework/fe-admin` (fixed group 1.0.18).

  - `fe-types`: new `@zucker-framework/fe-types/back-office` wire contract (plans with `prices[]`,
    public plans, user subscriptions, quota and mail rows) and the single `PortErrorReason` with the
    `PORT_ERROR` brand and `readPortError`.
  - `payment`: `PlanCatalogService`/`PlanCatalogStore` with per-interval/currency `prices`
    (`month | year | one_time | lifetime`, exact decimal strings, provider references), optimistic
    `revision`, plan offers (`planOfferId`, `resolveOffer`, frozen `PlanPriceSnapshot`) and
    `SubscriptionAssignmentService` with a per-reference payment ledger and explicit precedence
    (`recordPayment` returns `{ outcome, subscription, change }`). Plan exports are explicit.
    `admitPurchase` refuses at checkout a plan purchase whose payment would not improve the term
    (`PlanPurchaseRefusal`: active lifetime, a longer administrator term of another plan, a same-plan
    term covering the first recurring period, a billing provider subscription); same-plan one-time
    terms stack from max(now, current end); `purchasedAt` keeps a term revoked after the purchase
    revoked (outcome `revoked`). Administrator revocation and cancel no longer wait for an unsettled
    checkout. `HostedCheckoutAdapter.quote` (Stripe with `client.prices`, PayPal subscription plans)
    refuses a checkout whose provider price differs from the offer before any order exists.
  - `credit`: `EntitlementService` and `ResourceChargeService` (identity includes the counter, stale
    reservations expire in the charge path, concurrent uses get `in_progress`, confirmation failures
    after successful work are reported, optional caller `tx`).
  - `admin`: plan, user-subscription, quota and mail-log controller factories over `…Port`
    interfaces; branded port errors only; users/roles/permissions list filters are allow-lists with
    database paging.
  - `common`: `HttpExceptionFilter` keeps a port error's `reason`, `issues` and `details` in `result`.
  - `fe-http-client`/`fe-auth`: keepalive cookie refresh with interrupted-exchange marker and timeout
    (`createKeepaliveCookieRefresh`, `createRefreshExchange`) and the cookie session
    (`createCookieSession`, cross-tab sync) used by `fe-admin`. `guardedRefresh` rejects with 401
    while signed out (without exchanging the cookie) and, while only a summary is held, unless the
    token's subject (`subjectOf`, default JWT `sub`) is the summary's user.
  - `fe-admin`: Radix/Tailwind back-office pages, lazy pages and locales.

  Versioning: this stays a patch of the fixed group (1.0.18). As in earlier releases (see
  docs/package-release-1.0.2.md and the scoped payment 1.0.3 release in docs/package-release.md),
  the bump is the maintainer-selected group version, not a semver promise; read the breaking notes
  below before upgrading.

  BREAKING (`@zucker-framework/admin`): the users, roles and permissions `POST …/_query` and
  `POST …/_count` filters are allow-lists (`USER_FILTER`, `ROLE_FILTER`, `PERMISSION_FILTER` via
  `toAdminWhere`). A filter key that is not listed — other columns, relation names, `AND`/`OR`/`NOT`,
  object values, operators other than `$eq`/`$like` — now fails with 400 instead of reaching the
  database. Invalid `pageIndex`/`pageSize` now throw `BadRequestException` (400 with a message)
  instead of `ValidationException` with per-field `errors`. Migration: send only the listed fields
  (use `field$like` for substring search) and read the pagination error from `message` rather than
  `errors.pageIndex`/`errors.pageSize`; products that need more filter fields wrap the controllers
  with their own allow-list.

  Server template integration points (new in this release): `BillingPlanOffers.resolve` receives the
  buyer (`ownerId`), and fulfillment hooks that write plan entitlements declare `plans: true`; a plan
  sale with no such hook fails its fulfillment transaction instead of being fulfilled without the
  entitlement. Verified plan payments that are recorded without changing the term are published as
  `billing.plan-payment-unapplied` outbox events for a refund.

  Breaking (server template and its consumers): the provider-subscription list moved from
  `GET /management/subscriptions` (`billing:query`) to `GET /management/billing-subscriptions`;
  `/management/subscriptions` is now the user plan subscription API (RFC §8.3). `fe-admin` defaults to
  the new path; products still serving the old route must set `endpoints.billingSubscriptions`.

  Migration notes: the template migration `20261109000000_back_office` adds plan/price/payment-ledger
  tables, `billing_orders.configRevision` and `quota_reservations.activeResourceKey` (replacing the
  compound resource unique index). Products with their own quota/plan tables apply the equivalent
  steps listed in RFC §5 with their own constraint names; `BILLING_CATALOG_JSON` subscription offers
  are now only plan seeds once a plan claims them. The same migration ends with an idempotent data
  step that adds the back-office permission rows and the new starter menus (under existing starter
  groups only) to installations created before this release.

- Updated dependencies
  - @zucker-framework/fe-auth@1.0.18
  - @zucker-framework/fe-http-client@1.0.18
  - @zucker-framework/fe-types@1.0.18
  - @zucker-framework/fe-permission@1.0.18
  - @zucker-framework/fe-storage@1.0.18
