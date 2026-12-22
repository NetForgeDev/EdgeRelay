**English** | [فارسی](README.fa.md)

<p align="center">
  <img src="./assets/logo.svg" alt="EdgeRelay Logo" width="116" height="116">
</p>

# EdgeRelay

**EdgeRelay** is a single-file **Cloudflare Workers & Pages** reverse proxy and subscription manager for **VLESS**, **VMess**, and **Trojan** WebSocket (`ws`) servers.

---

## How It Works

Instead of connecting directly to your origin server's IP address, **EdgeRelay** acts as a WebSocket relay on Cloudflare's edge network:

1. You add your existing **VLESS**, **VMess**, or **Trojan** WebSocket servers (either individually or via external subscription URLs).
2. EdgeRelay rewrites those configs into new subscription links pointing to **clean Cloudflare IPs, CIDR ranges, or domains**, embedding the encoded origin target into the WebSocket path.
3. When a client connects, traffic goes to Cloudflare first and EdgeRelay transparently forwards the WebSocket stream to your origin server.
4. Any ordinary HTTP request that does not match your admin panel or subscription endpoints is proxied to a configurable **Fallback Website (Masquerade)** so the worker behaves like a normal site.

---

## Features

### 1. Core Proxy & Masquerade
- **Cloudflare Workers & Pages Compatible:** Runs seamlessly on both platforms with a single script.
- **WebSocket Relay:** Proxies `VLESS`, `VMess`, and `Trojan` WebSocket connections behind Cloudflare's edge.
- **Fallback Website (Masquerade):** Proxies unmatched web traffic to any target URL (e.g., `https://www.w3schools.com`) to blend in.
- **Unified Proxy Token Manager (Stealth Base62):** Single central registry for revocable, time-limited HMAC-SHA256 WebSocket relay tokens (patternless, variable-length Base62 with isolate-memory key caching), shared across Global Auth (`★ Default`), Subscriptions, and Quick Convert. Includes Search/Filter (`All / Active / Expiring / Expired / Disabled`), quick expiry (`+7d / +30d / +90d / Custom`), automatic `Subscription-Userinfo` client expiry display + instant cutoff on expiration, and an optional zero-KV-write **Soft Edge IP Limit** (RAM per-edge).

### 2. Subscriptions (Multi-Profile Output Engine)
Create as many independent subscription endpoints as needed, each with its own URL path and settings:
- **Core, Auto-Detect & Format:** Choose **Sing-box** (JSON), **Xray** (standard URIs), or **`Auto` (Client UA Auto-Detect)** — automatically serving **Xray URIs** (`v2rayNG`, `PattNG`, `Happ`, `Streisand`, `Shadowrocket`, `V2Box`), **Sing-box Outbounds JSON** (`Hiddify`, `Karing`, `NekoBox`, `Exclave`, `Husi`), or **Sing-box 1.12–1.15+ Full TUN Profiles** (`SFA`, `SFI`, `SFM`, `SFT`, `sing-box`), with configurable preferences for dual-core apps (`v2rayN` / `Throne`), fallback format, and `?target=` URL overrides (`singbox`, `singbox-full`, `xray`, `fnf`, `base64`, `plain`).
- **Per-Profile Sources:** Mix and match **Custom Servers**, **External Sub Links**, and profile-specific **Extra Servers** (`IP:Port` or `[IPv6]:Port`).
- **Generation Modes:** Independently toggle `IPv4 TLS`, `IPv4 No-TLS`, `IPv6 TLS`, `IPv6 No-TLS`, `Domain TLS`, and `Domain No-TLS`.
- **Fragmentation & Bypass Methods:**
  - `None`
  - `TLS Fragment` (with configurable fallback delay)
  - `TLS Record Fragment`
  - `F&F (Patterniha)` for Xray-based clients (`cs` & `fm` parameters) and optional **`dialMode` (SNI-Spoofing / Xray)** with built-in suggestions (`Decoy222.auto.chatgpt.com` for CDN/Worker with empty Final Mask, `oob.0` for IPv6, `oob.0,0`, `ttl.10`, `Keep Original`, or custom — plus an optional separate **IPv6 `dialModeV6` override** detected automatically by address across Subscriptions, Quick Convert & Telegram Bot)
- **ECH & Custom DNS:** Supports `domain+dns`, `dns`-only, `domain`-only, and static Base64/PEM ECHConfigList across `udp://`, `tcp://`, `tls://`, `https://`, `h3://`, `quic://`, and `local` — compatible with **Xray** (`ech=`) and **Sing-box** (`1.12–1.14+` typed DNS + `domain_resolver`, `1.10–1.11` legacy, or `Outbound Only`).
- **TLS & Transport Controls:** Per-profile `Fingerprint` (`random`, browser list, `unsafe`, `none`, omit, or custom), `ALPN`, `Allow Insecure`, `Randomize SNI Subdomain`, `Randomize DPI Headers` (or custom header key/value), `Packet Encoding`, and `Early Data`.
- **Independent `Global / Custom / Direct` Overrides, Multi-Transport & Keep Original:** Independently keep original IP, bypass Worker relay (`CF Domains = Direct`), or keep original Port; unlock **`WS`**, **`HTTPUpgrade`**, **`XHTTP`**, **`gRPC`**, and **`TCP`** (`raw`) transports in Direct mode; and optionally **Keep Original** server `FP`, `ALPN`, `Allow Insecure`, `Headers`, `Packet Encoding`, `EarlyData`, and `ECH`.
- **Custom Website & Support Headers + Expiry:** Configure `Profile-Web-Page-Url` and `Support-Url` globally or per profile (defaulting to GitHub), and automatically serve standard `Subscription-Userinfo` expiry headers when linked to a timed Managed Token.
- **Smart Dedupe & Custom Sub Prefix:** Port-aware duplicate detection (`type + uuid + host + port + path + tls`) toggleable both per output subscription and per input sub link, plus switchable external sub prefix (`🔗 [1/1]` vs `🔗 [SubName/1]`) and inline **Edit / + New** token controls.
- **Live Preview & Duplicate:** Preview generated output before saving and clone existing profiles in one click.
- **Built-in QR Code Generator:** Generate and download (PNG/SVG) offline QR codes for any subscription URL without external services.

### 3. Sources (Server & Subscription Inputs)
- **Custom Servers:** Add WebSocket `VMess`, `VLESS`, or `Trojan` links individually, edit fields through a visual modal editor, filter with live search, or import in bulk (non-WS configs are automatically filtered).
- **Server GeoIP Lookup & Batch Auto-Flag:** Inspect resolved IP and country per custom server, view cached country badges, or auto-flag all unflagged servers in one click.
- **External Subscription Links:** Fetch and merge servers from upstream URLs (supports raw URI lists, Base64, Sing-box JSON, and Xray 26+ flat / legacy JSON) with **Global & per-link Client User-Agent Spoofing** (isolated 15-minute KV caching per UA), an instant **Sub-Link Inspector** (testing HTTP latency, payload format detection with Clash/HTML warnings, and exact filtered protocol/transport counts), **auto-detected names** & **live Traffic/Expiry badges** (`Subscription-Userinfo`), per-link dedupe toggle, live search, mouse/touch **Drag-and-Drop reordering**, and optional `?sublink=` overrides.

### 4. Network & Pools
- **IP / CIDR / Domain Pool:** Supports single IPv4/IPv6 addresses, IPv4 CIDR, IPv6 CIDR (using `BigInt`), and clean domains with live pool statistics and popup bulk-add tools.
- **Cloudflare Domains:** Separate pools for **Worker Domains** (TLS & No-TLS) and **Pages Domains** (TLS only — automatically excluded from No-TLS variants).
- **Global Pools:** Configurable Cloudflare TLS ports (`443, 8443, 2053, 2083, 2087, 2096`), No-TLS ports (`80, 8080, 8880, 2052, 2082, 2086, 2095`), `ALPN` pool, and `Fingerprint` pool.
- **Interactive Duplicate Manager (`Dups`):** Detect case-insensitive and IPv6-normalized duplicate entries across all global and override pools and selectively choose which entries to remove or keep.

### 5. F&F Presets
- Store and manage reusable **Cipher Suites (`cs`)** and **Final Masks (`fm`)** presets (preloaded with `Fragment v1` and `Fragment v2` defaults, live JSON validator, and Format/Minify tools) for Xray F&F clients such as **PattNG**, **PattN**, and **Throne**.

### 6. General & Security
- **Zero-CDN Geist / Linear Admin Panel & Mini App UI:** Emoji-free monochrome SVG design system with a fixed **Desktop Sidebar App Shell** (`>= 960px`), 5-subtab **Settings**, 4-tab **Subscription Editor**, **3-mode Theme Switcher** (**True Black** default / **Midnight** / **Light**), fixed **Bottom Navigation Bar** & **Floating Save Bar** on mobile/Mini App, Bottom-Sheet modals with backdrop click-to-close & mobile anti-auto-keyboard, and zero external CSS, JS, or font dependencies.
- **Security & Maintenance:** HMAC-SHA256 signed `HttpOnly` session cookies, customizable admin panel path, password update support, and one-click upstream subscription cache clearing.
- **Backup & Restore:** Export/import JSON configuration files locally and manage up to 10 snapshots in Cloudflare KV (passwords excluded).
- **GeoIP Provider Manager:** Configure a priority fallback chain of custom or free GeoIP APIs with live testing, custom JSON field mapping, 7-day KV caching, and subrequest-budget batching.

### 7. Quick Convert (Instant Server Converter)
- Paste single or multiple links (`VMess`, `VLESS`, `Trojan`, `http/https` subscription URLs, Base64, Sing-box JSON, or Xray JSON) to automatically isolate tunnelable WebSocket servers, deduplicate entries, and auto-prefix country flags.
- Convert instantly using default settings, any existing subscription preset, per-conversion **Global / Custom / Direct** network overrides, **Client Spoof User-Agent** overrides (inheriting Global/per-link Spoof by default when fetching subscription URLs), or a **time-limited Managed Token**, with Plain, Base64, and QR outputs both in bulk and per server.

### 8. Optional Telegram Bot & Mini App (24/7 Webhook)
Disabled by default (zero overhead until enabled in **General & Security**):
- **Full Management via Inline Keyboards:** Create/edit/toggle/duplicate/delete Subscriptions (`Sing-box` / `Xray` / `Auto` + config file & offline 1-bit PNG QR export), manage **Custom Servers** (per-field UUID/Host/Path/SNI/TLS editor + GeoIP + Auto-Flag), **External Sub Links** (Global/per-link Spoof UA picker & live Inspect Link diagnostics), **IP/CIDR/Domain Pool** (filter + Dedupe), **Worker/Pages Domains**, **Global Ports**, **Proxy Token Manager** (timed tokens + Soft IP Limit), **KV Snapshots**, JSON Backup export, and Update Checker — all protected by 2-step confirmation prompts on critical actions.
- **Direct-Chat Quick Convert:** Paste any WS links or subscription URLs directly in chat to convert immediately using your permanently saved preset & settings (including live multi-server GeoIP, Base64, File & QR actions).
- **Seamless Telegram Mini App:** Automatically registers the persistent **`Open Panel`** Chat Menu Button (`setChatMenuButton`), syncs Telegram's native top/bottom frame colors live with your Dark/Light theme (zero-CDN native WebView bridge), and supports optional **cryptographic HMAC-SHA256 passwordless auto-login** for Allowed Admin Chat IDs.

---

## Supported Clients

- **Sing-box** (`1.10` – `1.14+`), **v2rayN**, **NekoBox**, **Karing**, **Hiddify**
- **Xray**, **v2rayNG**, **PattNG**, **Throne** (Android / Windows)

---

## Deployment Guide

> **Requirement:** A free [Cloudflare](https://dash.cloudflare.com/) account and a **KV Namespace** bound with the exact variable name **`KV`**.

### Step 1: Create a Cloudflare KV Namespace
1. Go to **Cloudflare Dashboard** → **Storage & Databases** → **KV**.
2. Click **Create a namespace**, enter a name (e.g. `edgerelay-kv`), and create it.

---

### Option A: Deploy on Cloudflare Workers
1. Go to **Workers & Pages** → **Create** → **Create Worker**.
2. Name your Worker (e.g. `edgerelay`) and click **Deploy**.
3. Click **Edit code**, replace the default code with the entire content of [`worker.js`](./worker.js), and click **Deploy**.
4. Go to **Settings** → **Bindings** → **Add** → **KV Namespace**:
   - **Variable name:** `KV` *(must be exact)*
   - **KV namespace:** Select the namespace created in Step 1.
5. Save the binding.

---

### Option B: Deploy on Cloudflare Pages

#### Method 1: Connect via GitHub (Recommended)
1. Fork this repository to your GitHub account.
2. In Cloudflare Dashboard, go to **Workers & Pages** → **Create** → **Pages** → **Connect to Git**.
3. Select your forked `EdgeRelay` repository and set:
   - **Framework preset:** `None`
   - **Build command:**
     ```bash
     mkdir -p dist && cp worker.js dist/_worker.js
     ```
   - **Build output directory:** `dist`
4. Click **Save and Deploy**.
5. Go to your Pages project **Settings** → **Bindings** (or **Functions** → **KV namespace bindings**):
   - **Variable name:** `KV` *(must be exact)*
   - **KV namespace:** Select your KV namespace for **Production**.
6. Go to **Deployments** and **Retry deployment** so the KV binding takes effect.

#### Method 2: Direct Upload
1. Download **`_worker.zip`** directly from the latest [Releases](https://github.com/NetForgeDev/EdgeRelay/releases) page (or download [`worker.js`](./worker.js), rename it to **`_worker.js`**, and compress it into a `.zip` file).
2. In Cloudflare Dashboard, go to **Workers & Pages** → **Create** → **Pages** → **Upload assets**, upload `_worker.zip`, and deploy.
3. Go to **Settings** → **Bindings**, add the KV namespace with variable name **`KV`**, and redeploy.

---

## Initial Setup

1. Open your Worker or Pages URL at the default admin path:
   ```text
   https://your-domain.workers.dev/panel
   ```
   *(Default password: `0000`)*
2. In **General & Security**, immediately change the **Admin Password**, customize your **Admin Panel Path**, and set your preferred **Fallback Website URL**.
3. Add your WebSocket servers or external subscription URLs in **Sources**.
4. Configure your Cloudflare IPs/CIDRs and domains in **Network & Pools**.
5. Customize or create output links in **Subscriptions**, verify them with **Live Preview**, and click **Save Changes**.

---

## Development & Local Building (Modular `src/`)

EdgeRelay's source code is organized modularly under `src/` (`config.js`, `utils.js`, `crypto.js`, `parsers.js`, `geoip.js`, `generator.js`, `proxy.js`, `admin-api.js`, `telegram*.js`, `index.js`, and pure unescaped HTML/CSS/JS under `src/ui/`). Prebuilt [`worker.js`](./worker.js) is kept committed at the repository root so direct Workers/Pages deployment works without any build step.

To rebuild `worker.js` and `_worker.zip` after editing files in `src/` (requires only Python 3 standard library — no Node.js or `pip` needed):
```bash
python build.py
```
To losslessly unpack any `build.py`-generated `worker.js` back into `src/`:
```bash
python split_worker.py
```
Both `build.py` and `split_worker.py` are compatible with `auto-py-to-exe --onefile` for standalone Windows `.exe` usage.

---

## Disclaimer

This project is intended for educational, research, and personal privacy/network-testing purposes. Users are responsible for complying with local laws and Cloudflare's Terms of Service.

## License

Released under the [GNU Affero General Public License v3.0 (AGPL-3.0)](./LICENSE).

---

<sub>Built and refined with the assistance of AI tools.</sub>
