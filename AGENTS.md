# EdgeRelay — Technical Project Handoff & Architecture Spec (v3.11.0)

This repository is **EdgeRelay** (`https://github.com/NetForgeDev/EdgeRelay`), licensed under **GNU AGPL-3.0**.
It is a **single-file Cloudflare Workers & Pages application (`worker.js`)** backed by **Cloudflare KV (`env.KV`)** that acts simultaneously as:
1. A **WebSocket Reverse Proxy** relaying `VMess`, `VLESS`, and `Trojan` (`ws`) traffic through Cloudflare's edge network to hide origin IPs.
2. A **Multi-Profile Subscription Engine** generating independent **Sing-box (JSON)** and **Xray (URI / Patterniha F&F)** endpoints.
3. An instant **Quick Server Converter** supporting raw URIs, Base64, Sing-box JSON, Xray JSON, and `http/https` subscription URLs.
4. A **Zero-CDN Self-Contained Web Admin Panel** with GeoIP provider management, offline QR generation, and KV/JSON backup management.

---

## 1. Repository Structure
Source code is organized modularly under `src/` and compiled into a single self-contained `worker.js` (plus `_worker.zip`) using the stdlib-only Python builder `build.py` (no Node.js / npm required):
- `src/config.js` — License header, constants (`APP_VERSION`, `GITHUB_REPO_URL`), `DEFAULT_CONFIG`, `DEFAULT_GEO_PROVIDERS`, `BASE_SUB_DEFAULTS`, normalization, `migrateLegacyConfig`, `getConfig`.
- `src/utils.js` — `Base64`, IPv4/IPv6/CIDR helpers, `addressSelector`, `fetchWithTimeout`, version & URL helpers.
- `src/crypto.js` — Admin HMAC-SHA256 cookie auth (`signHmac`, `createSessionCookie`, `isAuthenticated`), cryptographic Telegram Mini App `initData` HMAC-SHA256 verifier (`verifyTelegramInitData`, 24h replay window + allowlist), & Stealth Base62 proxy token (`bytesToBase62`, `base62ToBytes`, `hmacKeyCache`, `resolveWsPathPrefix`, `verifyWsSegment`).
- `src/parsers.js` — `cleanParsedServer`, `decodeUriConfig`, `extractOutboundFromJson` (Sing-box JSON, Xray 25.9+/26+ flat VLESS/VMess/Trojan JSON, and legacy `vnext`/`servers` JSON), `parseConfigSource`.
- `src/geoip.js` — Cloudflare DoH, GeoIP provider chain, `lookupGeoBatch` with 50-subrequest budget protection.
- `src/generator.js` — Sing-box / Xray / F&F / ECH builders, `generateServerVariants`, `formatVariantsOutput`, `buildSubscriptionContent`, `handleSubscriptionRequest`.
- `src/telegram.js` — Optional Telegram Bot & Mini App webhook engine (`handleTelegramWebhook`), media-safe `tgEdit` fallback (`sendMessage` when editing document/photo/expired messages), DRY `tgConfirmView` 2-step confirmations across all destructive/critical actions, offline 1-bit PNG QR encoder (`encodeQrPng` reusing `generateQrMatrix`), Dashboard, paginated Subscriptions manager, persistent Quick Convert with live GeoIP lookup, Proxy Auth, Tools, KV Snapshots, Fallback URL editor, and Bot API webhook + `setChatMenuButton` (`Open Panel`) helpers.
- `src/telegram-manage.js` — Paginated Telegram Bot CRUD managers for Input Sources (Custom Servers WS with full per-field editing [Name, UUID/Pass, Address, Port, Host, Path, SNI, TLS], raw link edit, GeoIP/Auto-Flag, delete + External Sub Links) and Network & Pools (IP/CIDR/Domain Pool with All/IPv4/IPv6/Dom filter & Dedupe, Worker/Pages Domains, and Global TLS/No-TLS Port toggle grid).
- `src/telegram-sub-editor.js` — Full Telegram Bot Subscription Creator (`Sing-box Clean`, `Xray F&F`, `Xray Standard`) and 6-section interactive Subscription Profile Editor (Name/Path/Random Path, Sources, 6 Gen Modes, Extra Servers, Fragment/F&F + CS/FM presets, ECH+DNS presets & schema, TLS/FP/ALPN/Headers/PacketEncoding, Proxy Auth + token rotation, and Custom IP/Domain/Port overrides).
- `src/proxy.js` — `handleWebSocketProxy` (pure `fetch()` WebSocket reverse proxy with 5-min `PROXY_CACHE_TTL` + 30s `FORCE_REFRESH_COOLDOWN`).
- `src/admin-api.js` — `handleAdminPanel` (all Admin Panel REST API routes).
- `src/index.js` — `export default { async fetch(...) }` top-level request router.
- `src/ui/` — Pure, unescaped Admin Panel UI sources: `panel.html`, `styles.css`, `qr.js` (offline ISO/IEC 18004 SVG QR engine), `app.js`.
- `build.py` — Standalone Python 3 stdlib-only builder & unpacker (`auto-py-to-exe --onefile` compatible). Injects `src/ui/*` into `getAdminPanelHtml` with automatic JS template literal escaping & validation, concatenates `src/*.js` in deterministic order with lightweight module/UI markers (`// @edgerelay-module: ...`, `// @edgerelay-ui`, `/* @edgerelay-start: ... */`), and outputs `worker.js` + `_worker.zip` (with `_worker.js` at archive root). Supports `python build.py --unpack` for lossless reverse extraction.
- `split_worker.py` — Permanent future-proof unpacker (`auto-py-to-exe --onefile` compatible) that restores any `build.py`-generated `worker.js` back into `src/*` using embedded markers (supports `--out <dir>` and `--force`, safe across future modules and UI changes).
- `worker.js` — Built single-file output kept committed at repo root so direct Cloudflare Workers copy-paste and Cloudflare Pages Git Integration (`mkdir -p dist && cp worker.js dist/_worker.js`) work without Node.js.
- `assets/logo.svg` — Official **Edge Bridge** vector emblem.
- `.github/workflows/release.yml` — Automated release on `v*` tag push: runs `python3 build.py --ci` to produce `worker.js` + `_worker.zip`, extracts annotated tag notes via Python 3 (stripping `-----BEGIN (SSH|PGP|X509) SIGNATURE-----` even if concatenated without a trailing newline), and publishes `worker.js` + `_worker.zip`.
- `README.md`, `README.fa.md`, `LICENSE` (GNU AGPL-3.0).

---

## 2. Cloudflare KV Keys & Caching Strategy
Binding name MUST remain `env.KV`:
- `worker_config` — Full config stored as `Base64(JSON)`. Cached in isolate RAM (`cachedConfig`, `CACHE_TTL = 30000ms` for admin/sub routes; `PROXY_CACHE_TTL = 300000ms` (5 min) for `handleWebSocketProxy` with a 30s-cooldown `FORCE_REFRESH_COOLDOWN` automatic KV refresh on auth mismatch so newly rotated tokens work immediately across isolates without brute-force abuse).
- `sub_cache:<Base64(url|ua)>` — External subscription cache (`expirationTtl: 900`, 15 min), isolated per effective spoofed User-Agent via `buildSubCacheKey`.
- `gh_update_cache` — GitHub latest release cache (`UPDATE_CACHE_TTL = 14400`, 4 hours; 15 min backoff on 403/429; 60s manual re-check cooldown).
- `edgerelay_backups` — Single key holding up to 10 KV snapshots (excludes `adminPassword`).
- `geo_cache_map` — Single compact JSON map (capped at 500 entries, 7-day TTL per entry) so batch GeoIP lookups use 1 KV read + 1 KV write instead of N writes.
- `sub_meta_map` — Single compact JSON map (capped at 100 entries, 24h TTL per entry) storing upstream External Subscription Links' detected titles and `Subscription-Userinfo` traffic/expiry metadata (`upload`, `download`, `total`, `expire`).
- `tg_state:<chatId>` — Ephemeral Telegram Bot conversation state (`expirationTtl: 300`, 5 min; only created during interactive Quick Add / Quick Convert preset selection).
- `tg_last_conv:<chatId>` — Short-lived cache (`expirationTtl: 1800`, 30 min) of the latest Telegram Quick Convert result to power instant post-convert actions (File, Base64, GeoIP details, QR, Re-run + Flag, and `🔄 Re-convert Last Input` after changing settings). Persistent Quick Convert preset & settings live in `config.telegramConvertPrefs`.

---

## 3. Request Routing (`export default.fetch`)
Requests are routed strictly in this order:
1. **`Upgrade: websocket` → `handleWebSocketProxy(request, env)`:**
   - Path structure: `/<prefix>/<Base64(host:port[/path])>[/additionalPath]`.
   - Enforces **Stealth Base62 HMAC Proxy Auth** when `config.enableProxyAuth` is enabled OR when subscription-level auth is configured and `firstSeg.length >= 21`. Returns `403` on invalid/revoked tokens.
   - Strips `pathSegments[0]`, decodes target, and forwards WS stream to origin (`0%` throughput impact; `<0.2ms` warm handshake overhead via isolate-cached `CryptoKey` in `hmacKeyCache`).
2. **Admin Panel (`config.adminPath`, default `/panel`) → `handleAdminPanel(...)`:**
   - Authenticated via stateless **HMAC-SHA256 `HttpOnly` cookie (`cf_sub_auth`)** signed with `config.adminPassword` (password rotation invalidates all old sessions).
   - Endpoints: `POST /login`, `POST /logout`, `GET /session`, `GET/POST /config`, `POST /preview`, `POST /convert`, `POST /geo-lookup` (supports `{ hosts, draftProviders, cacheOnly }`), `POST /geo-test`, `POST /clear-geo-cache`, `POST /clear-cache`, `GET/POST/DELETE /backups`, `GET /backups/download`, `POST /backups/restore`, `GET /check-update`, `POST /telegram/set-webhook`, `POST /telegram/remove-webhook`, `POST /telegram/status`, `POST /telegram/miniapp-auth`, `POST /sublink-meta`, `POST /sublink-inspect`.
3. **Optional Telegram Webhook (`POST config.telegramWebhookPath`, default `/tg-webhook`) → `handleTelegramWebhook(...)`:**
   - Only active when `config.telegramEnabled && config.telegramBotToken` (zero overhead when disabled).
   - Always reads fresh config (`getConfig(env, true)`) before handling webhook updates so multiple Workers/Pages sharing the same KV never suffer stale-cache overwrites.
   - Verifies `X-Telegram-Bot-Api-Secret-Token` against `config.telegramWebhookSecret` and enforces `config.telegramAllowedChatIds` allowlist (fails closed; allows `/id` only when allowlist is empty for initial setup).
   - `tgRegisterWebhook` registers bot commands and keeps Telegram's Chat Menu Button on `{ type: 'commands' }` so `/commands` remain accessible while Mini App launches via the Dashboard button or BotFather's `OPEN` button.
4. **Subscription Profiles (`config.subscriptions`) → `handleSubscriptionRequest(...)`:**
   - Exact match on `sub.enabled !== false && normalizePath(sub.path) === reqPath`. Each profile supports `singbox`, `xray`, or **`auto` (Client UA Auto-Detect)** via `detectClientTarget` (supporting `?target=` query overrides: `singbox`, `singbox-full`, `xray`, `fnf`, `base64`, `plain`), `Vary: User-Agent`, and Sing-box 1.12–1.15+ Full Profile wrapping (`wrapSingboxFullProfile` for `SFA`/`SFI`/`SFM`/`SFT`/`sing-box` apps). Optional `?sublink=` query param supported.
   - Response headers include: `Content-Type`, `Profile-Title: base64:<UTF-8>`, `Content-Disposition` (ASCII fallback + RFC 5987 `filename*=UTF-8''`), `Profile-Web-Page-Url`, `Support-Url` (configurable globally + per-subscription overrides, default `GITHUB_REPO_URL`), and `Subscription-Userinfo: upload=0; download=0; total=0; expire=<unix_sec>` whenever an expiry is configured (on the subscription or its assigned Managed Token). Expired/disabled subscriptions return `403`.
5. **Fallback Masquerade Website:** Any unmatched normal HTTP request is proxied to `config.defaultWebsite` (never affected by Proxy Access Token).

---

## 4. Core Backend Subsystems (`src/*.js` → `worker.js`)
- **Config Normalization & Migration:** `BASE_SUB_DEFAULTS`, `DEFAULT_GEO_PROVIDERS`, `DEFAULT_CONFIG`, `normalizeSubscription`, `normalizeGeoProvider`, `migrateLegacyConfig`, `toStrArray`, `toPortArray`.
- **Stealth Base62 Proxy Access Token (DPI-Resistant):**
  - Functions: `bytesToBase62`, `base62ToBytes`, `subScopeTagBytes`, `getWsHmacKey`, `computeWsHmac8`, `resolveWsPathPrefix`, `verifyWsSegment`.
  - Packet format: `[nonce (6B, byte0 != 0) || maskedScopeTag (2B XOR SHA256(nonce)[0..1]) || hmac8 (8B over nonce+scopeTag+encodedTarget) || randomPad (0..5B)]` → pure `[0-9A-Za-z]` Base62 (`21–29` chars). Zero fixed prefixes, zero dots, variable length.
  - Unified **Proxy Token Manager (`config.proxyTokens` + `config.defaultProxyTokenId`)**: single source of truth for ALL revocable & time-limited proxy tokens (`{ id, name, token, enabled, expiresAt, maxIps, note }`) across Global Auth (`★ Default`), Subscriptions (`inherit`/`disabled`/`token`), and Quick Convert — no separate Global Proxy Token field or duplicate Subscription Expiry field. Legacy `proxyAuthToken` auto-migrates to `id: '__global__'` (`scopeTag: [0, 0]`) and legacy per-sub `custom` tokens preserve exact `scopeTag` bytes. Supports optional RAM-only **Soft Edge IP Limit** (`maxIps`, 90s sliding window, 0 KV writes).
- **Universal Config Parser:**
  - `extractOutboundFromJson` (Sing-box JSON, Xray 25.9+/26+ flat & legacy JSON) + `parseConfigSource(rawText, depth, allowedTransports)` (raw URIs, Base64, `http/https` subLinks). Supports `ws`, `httpupgrade`, `xhttp` (`splithttp`), `grpc`, and `tcp` (`raw`) when `domainsMode === 'direct'` (Worker Relay enforces `ws`-only), and captures original `fp`, `alpn`, `allowInsecure`, `ech`, `headers`, `packetEncoding`, `earlyData`, `serviceName`, `mode`, `extra`, and `authority` for **Keep Original** mode.
- **Address & Variant Engine:**
  - `addressSelector` (IPv4, IPv4 CIDR, IPv6, IPv6 CIDR via `BigInt`, domains).
  - `resolveSubResources` (supports Global or per-subscription Custom `ipPoolMode`, `domainsMode`, `portsMode`; Pages domains excluded from No-TLS).
  - `generateServerVariants` supports independent 3-mode overrides (`global` / `custom` / `direct`) on `ipPoolMode`, `domainsMode` (`direct` = no Worker relay, keeps original Host/SNI/Path), and `portsMode` (`direct` = keeps original server port), enabling any combination (classic Relay, Clean CF IP + Ports without Worker relay, or pure Direct passthrough) while still applying Core formatting, Fragment/F&F, ECH+DNS, FP, ALPN, Headers, Packet Encoding & EarlyData.
  - `formatVariantsOutput`, `toSingboxOutbound` + `buildSingboxDnsBlock` (`modern` Sing-box 1.12–1.14+ typed DNS + `domain_resolver`, `legacy` 1.10–1.11, `outbound_only`), `buildXrayUriParams` + `toStandardUri` + `buildXrayEchValue` (Xray `ech=domain+dns`, Patterniha F&F `cs`/`fm`/`fp=unsafe`/`headerType=none`, optional `dialMode` & IPv6-specific `dialModeV6` override [selected automatically via `isIpv6(serverAddr)`, supporting `Same as Default`, `none`, `original`, presets & custom] — emitted independently on Xray/VMess, `Decoy222.*` TLS-only).
- **GeoIP Provider Chain & 50-Subrequest Protection:**
  - `resolveHostToIp` (Cloudflare DoH JSON `A`/`AAAA`), `extractGeoResult` (auto-detects `country_code`/`countryCode`/`country`/`ip`/`flag` + custom dot-path mapping), `buildProviderUrl` (`{ip}` vs `{query}`), `queryGeoProvider` (`single_get`, `single_post`, `batch_countryis`, `batch_ipapi`), `lookupGeoBatch`.
  - Tracks a subrequest budget (`maxBudget = 38`) to stay safely under Cloudflare Workers Free Plan's **50-subrequest limit**. Skips DoH when providers only use `{query}`. Unresolved overflow hosts are returned in `pendingGeoHosts` and hydrated in 15-host client-side chunks via `POST /geo-lookup`.

---

## 5. Admin Panel UI Architecture (`src/ui/*` → `getAdminPanelHtml`)
Six top-level tabs:
1. **Subscriptions:** Search bar, profile cards (Copy URL with `#Name`, offline QR Code modal, Live Preview, Duplicate, Delete), rich modal editor with selective source picker (`#source-picker-modal`, matched by entry string not index), Fragment/F&F method, ECH+DNS, Proxy Access Token, Random Path generator, and Network & Pools Override.
2. **Quick Convert:** Universal input (URIs, Base64, Sing-box/Xray JSON, up to 15 `http/https` subLinks using `fetchSublinkRaw` with Global/per-link Spoof UA inheritance or per-convert Spoof UA override), visible `Auto Country Flag` toggle (default ON), collapsible 3-tab Settings (`Core & Bypass`, `Routing & Pools`, `TLS & Headers`, load preset from any Subscription including `Auto`), automatic 15-host GeoIP chunk hydration, bulk & per-item Copy/Base64/QR/Geo Inspect.
3. **Sources:** Custom Servers & External Subscription Links (collapsible > 6 items, auto-expand + auto-focus on `+ Add`, live search bars, unified mouse/touch **Pointer-Events Drag-and-Drop** reordering via `.drag-handle`), Global & per-link **Client Spoof User-Agent** (`config.defaultSublinkSpoof` + `config.sublinkSpoof` with isolated KV caching), built-in **Sub-Link Inspector (`POST /sublink-inspect`)** showing HTTP status, latency, detected payload format (`Clash YAML` / `HTML` warnings), and filtered counts by protocol/transport, auto-detected labels & `Subscription-Userinfo` traffic/expiry badges, per-sublink dedupe (`config.sublinkDedupe`) + port-aware `makeServerDupKey`, switchable `subPrefixMode`, visual server editor with GeoIP & Flag, and batch **Auto Flag**.
4. **Network & Pools:** IP/CIDR/Domain Pool (live `All / IPv4 / IPv6 / Domains` filter preserving hidden items & order), `Sep: ,` / `Sep: ↵` toggle, `Expand/Collapse`, `+ Add` modal (with optional duplicate skip), interactive **Duplicate Manager (`Dups` → `#dedupe-modal`)** across all 9 global & override pools, Worker/Pages domains, compact port grids, interactive ALPN/FP toggle chips.
5. **F&F Presets:** Cipher Suites (`cs`) & Final Masks (`fm`) library (collapsible > 4 items, `Fragment v1` & `v2` defaults, live JSON validator + Format/Minify).
6. **General & Security:** Fallback Masquerade URL, global Subscription Website & Support URLs, randomizable Admin Panel Path, password change, Global Proxy Access Token, 6-tile live System Overview, Clear Sub Cache + Update Checker, **Unified Proxy Token Manager** (Search + All/Active/Expiring/Expired/Disabled filters, Create/Edit/Extend `+7d/+30d`/Rotate/Soft IP Limit/Delete — shared across Subscriptions & Quick Convert), **Telegram Bot & Mini App (Optional)**, **GeoIP API Providers**, and **Backup & Restore**.

Other built-in UI components:
- **Pure-SVG Offline QR Engine** (`generateQrSvg`, ISO/IEC 18004 Versions 1–40, PNG & SVG download).
- **Smart `Unsaved Changes` + `Discard`** (`buildComparableSnapshot` compares live DOM + `state` against `savedComparable`; manual reverts clear dirty state automatically).
- **Unified Confirm Modal** (`confirmDelete` with `danger`/`primary`/`warning` variants; never use native `confirm()`/`prompt()`).
- **Stacked Modal Scroll Lock, Backdrop Click-to-Close & Anti-Auto-Keyboard:** `openModal`/`closeModal` + `syncBodyScrollLock()`, backdrop outside-click closing (guarded against drag-select via `mousedown`) + `Escape` close, and touch-aware `focusDesktopOnly` + `blur()` so mobile/Mini App keyboards never pop up automatically on modal open.
- **Geist / Linear Design System & Responsive App Shell (`v3.5.0`, Zero-CDN, Emoji-Free UI Chrome):**
  - **Desktop (`>= 960px`):** Fixed `248px` Left Sidebar (`.desktop-sidebar`) with grouped navigation (`Core`, `Infrastructure`, `System`), crisp monochrome stroke SVG icons, live `tabular-nums` counters, auth status indicator, utility footer (Theme, GitHub, Logout, Update pill), and single-row sticky Top Bar (`58px`).
  - **Mobile & Telegram Mini App (`< 960px`):** Compact sticky header, fixed 6-tab **Bottom Navigation Bar** (`.bottom-nav`, strictly inside `#app-view`, active at `< 960px`; legacy `.tabs-bar` removed), mobile-only **Floating Save Bar** (`.floating-save-bar`), native **Bottom-Sheet Modals** (`<= 640px`, keeping `#confirm-modal` centered), `16px` mobile inputs, `safe-area-inset` padding, native Zero-CDN `tgPostEvent` frame theming, and passwordless HMAC Mini App auto-login.
  - **Segmented Sub-Tabs (`.seg-tabs`):** 5-subtab `Settings` (`General`, `Proxy Tokens`, `Telegram Bot`, `GeoIP`, `Backups`) and 4-tab `#sub-modal` (`General`, `Routing & Sources` with `CF Domains` directly above `Allowed Transports`, `Bypass & ECH`, `TLS & Headers`).
  - **3-Mode Theme Switcher & DRY Architecture:** **True Black Geist** (default) / **Midnight Linear** / **Zinc Light**, explicit 3-mode `EarlyData Length` & `EarlyData Header Name` (`Omit / Remove` stripping `?ed=` from `path`, `Keep Original Server`, `Custom`), declarative `CFG_STR_FIELDS` / `CFG_BOOL_FIELDS` + unified `api.json`/`api.withBtn` in `src/ui/app.js`, and composition-based `createTgCtx` + `tgBuildToggleRows` across `src/telegram*.js`.

---

## 6. Strict Engineering & Editing Constraints (DO NOT VIOLATE)
1. **Modular Source → Single-File Output & Zero-CDN:** Edit modular source files under `src/` and ALWAYS rebuild `worker.js` via `python build.py` (or `build.exe`). Keep `build.py` 100% Python stdlib-only (no Node.js/npm/pip dependencies). NEVER add external CSS, JS, fonts, or external QR APIs.
2. **Pure UI Sources & Build-Time Template Escaping:** Edit `src/ui/panel.html`, `src/ui/styles.css`, `src/ui/qr.js`, and `src/ui/app.js` as standard HTML/CSS/JS (no manual double-escaping needed). `build.py` automatically escapes `\`, `` ` ``, and `${` and substitutes the explicit runtime tokens (`{{APP_VERSION}}`, `__ADMIN_PATH__`, `__APP_VERSION__`, `__GITHUB_REPO_URL__`, `__ALL_TLS_PORTS__`, `__ALL_NOTLS_PORTS__`), failing the build if any unescaped backtick or unexpected `${...}` leaks.
3. **No Direct Outbound TCP Sockets:** NEVER add `import { connect } from 'cloudflare:sockets'` — EdgeRelay MUST remain a pure `fetch()` WebSocket reverse proxy.
4. **Schema Compatibility:** Any new config/subscription/provider field MUST be added to `DEFAULT_CONFIG`/`BASE_SUB_DEFAULTS`, normalized in `normalizeSubscription`/`normalizeGeoProvider`/`migrateLegacyConfig`, and included in `buildComparableSnapshot` if editable in UI.
5. **Mobile & Cross-Browser Safety:** Preserve `overflow-x: clip`, `minmax(0, 1fr)`, `min-width: 0`, and `@media (max-width: 600px)` rules (`.item-row`, `.backup-row`, `.qc-item` — always place `@media` overrides *after* base `flex: 1 1 220px` rules so column flex-basis does not create vertical gaps). NEVER use `<linearGradient id="...">` inside inline HTML `<svg>` elements inside `.hidden` containers (WebKit bug — keep gradients on CSS `.auth-logo`/`.brand-icon`). Keep `<title>EdgeRelay</title>`.
6. **Cloudflare Free-Tier Safety:** Never add per-connection KV reads/writes in `handleWebSocketProxy`; keep batch operations safely under the **50 subrequest/invocation** limit via client-side chunking (15 items/chunk) and consolidated KV maps.
7. **Always Preserve Attribution:** Keep `GITHUB_REPO_URL` as the default fallback for `Profile-Web-Page-Url` and `Support-Url`, and keep the AGPL-3.0 header.
8. **Keep `AGENTS.md` Synchronized:** Whenever routes, KV keys, UI architecture, version milestones, or critical constraints change, update `AGENTS.md` alongside the code changes.

---

## 7. Potential Future Roadmap Ideas
- Optional **Clash / Mihomo (YAML)** output core per subscription profile.
- Optional **build-time minification (`esbuild`)** inside `.github/workflows/release.yml` for smaller release bundles while keeping repo `worker.js` readable.
- Optional **Subscription Traffic / Expiry / Update-Interval** custom headers (`Subscription-Userinfo`, `Profile-Update-Interval`).

---

Follow all architecture rules, KV schemas, and editing constraints above whenever modifying this repository.