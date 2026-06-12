# Sateva MDM Layer — Setup Guide

The MDM (Mobile Device Management) layer lets admins remotely provision and
manage Sateva-owned Android devices via **Google's Android Management API
(AMAPI)**. It is fully **additive** and gated behind `MDM_ENABLED`.

When `MDM_ENABLED=false` (the default) nothing in the existing system changes:
the MDM routes are not mounted, the `mdm_*` tables sit empty, and the mobile
app's hidden Device Status screen is unreachable.

---

## 1. Architecture recap

```
React admin portal (hotspot/client, :3000)
   │  JWT (existing admin auth)
   ▼
hotspot backend (:3001)   /api/admin/mdm/*        ← thin bridge (mdmPlatformClient.js)
   │  x-admin-secret = MOBILE_PLATFORM_API_SECRET
   ▼
mobile-platform-backend (:3010)   /api/mobile/admin/mdm/*   ← MDM core lives here
   │  Google service-account auth
   ▼
Google Android Management API (AMAPI)  ──pushes policies──▶  Sateva Android devices
                                       ◀──status webhook──
```

- **mdm_* tables** live in `mobile-platform.db` (the 3010 DB).
- **googleAmapi.js** wraps AMAPI. Every call returns `{success, data, error}`
  and never throws, so a missing/half-config never crashes the server.

---

## 2. Environment variables (3010 — mobile-platform-backend `.env`)

```
MDM_ENABLED=true
GOOGLE_AMAPI_PROJECT_ID=your-gcp-project-id
GOOGLE_AMAPI_SERVICE_ACCOUNT_KEY=/absolute/path/to/service-account.json
GOOGLE_AMAPI_ENTERPRISE_ID=enterprises_id_without_the_prefix
MDM_WEBHOOK_SECRET=a-long-random-string
```

> The service-account JSON file must be kept **out of git** (it is covered by the
> existing `.env`/secret ignore rules — store it outside the repo or in an
> ignored path).

## 3. Environment variables (3001 — hotspot `.env`)

```
MDM_ENABLED=true
# (existing) the hotspot backend already proxies to 3010 with these:
MOBILE_PLATFORM_API_URL=http://localhost:3010
MOBILE_PLATFORM_API_SECRET=<must equal MOBILE_ADMIN_SECRET on 3010>
```

Both backends must agree on `MDM_ENABLED`. The 3001 flag controls whether the
bridge routes and the admin-portal "MDM" menu appear.

---

## 4. Google Cloud provisioning (one-time)

1. **Create / pick a GCP project.** Note the project ID →
   `GOOGLE_AMAPI_PROJECT_ID`.
2. **Enable the Android Management API** for the project
   (`console.cloud.google.com` → APIs & Services → Enable APIs →
   "Android Management API").
3. **Create a service account** with the *Android Management User* role.
   Create a JSON key for it and download it →
   `GOOGLE_AMAPI_SERVICE_ACCOUNT_KEY` points at this file.
4. **Create an enterprise.** AMAPI enterprises are created via the
   `signupUrls` + `enterprises.create` flow, or with Google's
   [quickstart colab](https://developers.google.com/android/management/quickstart).
   The resulting id (the part after `enterprises/`) →
   `GOOGLE_AMAPI_ENTERPRISE_ID`.
5. **(Recommended) Wire status callbacks.** AMAPI delivers device notifications
   via Cloud Pub/Sub. Bridge those to
   `POST /api/mobile/admin/mdm/webhook/status` and sign each forwarded payload
   with `MDM_WEBHOOK_SECRET` (HMAC-SHA256 of the JSON body, in the
   `x-mdm-signature` header).

Until steps 1–4 are done, `googleAmapi.isConfigured()` returns `false` and
every enroll/push call responds with a graceful `502 … MDM not configured` —
no crashes, and the rest of the system keeps working.

---

## 5. Flipping it on

1. Set the env vars above on **both** backends and restart them.
2. On startup the 3010 log prints `MDM layer enabled: /api/mobile/admin/mdm mounted`.
3. The admin portal shows a new **MDM** menu (Devices). Enroll a device, push
   policies, watch status roll in.
4. **Verify the production flow is untouched:** on a normal phone, register →
   buy → activate → connect still works exactly as before.

To roll back instantly: set `MDM_ENABLED=false` and restart. Everything reverts
to today's behavior; the `mdm_*` tables are simply ignored.

---

## 6. Endpoint reference (3010, all under `/api/mobile/admin/mdm`)

| Method | Path | Auth | Purpose |
|---|---|---|---|
| POST | `/devices` | x-admin-secret | Create a device record |
| GET | `/devices` | x-admin-secret | List devices (+ latest status) |
| GET | `/devices/:id` | x-admin-secret | Device detail + status + enrollment |
| DELETE | `/devices/:id` | x-admin-secret | Retire (soft delete → `retired`) |
| POST | `/devices/:id/enroll` | x-admin-secret | Generate enrollment QR via AMAPI |
| GET | `/devices/:id/enrollment` | x-admin-secret | Fetch latest enrollment/status |
| POST | `/policies/{wifi,vpn,hotspot,branding,quota}` | x-admin-secret | Create a policy |
| GET | `/policies/:deviceId` | x-admin-secret | List a device's policies |
| PUT | `/policies/:id` | x-admin-secret | Update a policy (clears pushed_at) |
| POST | `/policies/:id/push` | x-admin-secret | Push policy to device via AMAPI |
| GET | `/devices/:id/status` | x-admin-secret | Latest device health |
| POST | `/webhook/status` | **HMAC signature** | AMAPI status callback |

All non-webhook endpoints require the `x-admin-secret` header
(= `MOBILE_ADMIN_SECRET`). When `MDM_ENABLED=false` none of them are mounted.













⏺ The full MDM layer is built, wired, and verified. Here's the summary.

  What I built (all additive, all behind MDM_ENABLED, default false)

  Phase 1 — Inventory: Confirmed zero pre-existing MDM code anywhere. Built fresh; extended
  nothing existing.

  3010 — mobile-platform-backend (MDM core):
  - config.mdm block + 4 mdm_* tables (additive CREATE TABLE IF NOT EXISTS, no existing
  table touched)
  - services/googleAmapi.js — real AMAPI v1 client, but every call returns {success, data, 
  error} and never throws (installed googleapis; inert/graceful until you provision Google)
  - routes/mdm.js — devices CRUD, enrollment, 5 policy types, push, status, and a
  signature-verified /webhook/status (HMAC x-mdm-signature)
  - Mounted only when the flag is on, and before the generic /api/mobile/admin router (a
  prefix-match bug I caught and fixed — it was 401'ing the webhook)
  
  3001 — hotspot backend (bridge): mdmPlatformClient.js + mdmAdminController.js proxy
  /api/admin/mdm/* → 3010, reusing the existing JWT admin auth, forwarding upstream status
  codes. Plus /api/admin/features for the menu flag.

  React admin portal: conditional MDM menu item, MDMDevices (list + enroll/QR modal),
  MDMDeviceDetail (Overview / Policies / Status auto-refresh / Logs tabs, all 5 policy
  forms with create/edit/push).

  Flutter app — exactly one new screen: DeviceStatusScreen, reached only by long-press on
  the Home logo when MdmService.isManagedDevice() is true (channel com.sateva.mobile/mdm;
  Android device-owner check, iOS always false). Native handlers added to MainActivity.kt +
  AppDelegate.swift. No existing screen, flow, theme, tab, or the WireGuard/PayPal path 
  was changed.

  Docs: SETUP_MDM.md (full Google Cloud provisioning guide) + env vars in both .env.example
  files.

  Verification done

  - Flag OFF (default): 3010 boots, MDM routes return 404 (truly not mounted), mdm_* tables
  created empty, existing endpoints unchanged. Bridge returns 503 without ever
  touching 3010. Portal menu hidden (mdm_enabled:false).
  - Flag ON: device CRUD ✓, admin-secret enforced (401 without) ✓, all 5 policy types
  create ✓, signed webhook records status ✓, bad signature rejected ✓, retire→soft-delete
  ✓, existing /admin/overview still 200 ✓.
  - Bridge: proxies create/list/policy/enroll with correct status forwarding (201/200/502)
  ✓.
  - Enroll with Google unconfigured: graceful 502 "MDM not configured", no crash ✓.
  - React: npm run build succeeds (no errors).
  - Flutter: dart analyze lib clean — zero issues in my files (6 pre-existing info lints
  elsewhere).

  What I could not run (needs live infra, not code)

  The full production user flow (register→pay→WireGuard→connect) needs real PayPal/devices,
  and live AMAPI enrollment needs your Google Cloud setup — that's "Not set up yet," so
  SETUP_MDM.md walks through provisioning. When you're ready, set MDM_ENABLED=true on both
  backends and the GOOGLE_AMAPI_* vars on 3010.

  Nothing is committed — all changes are in your working tree. Tell me what you want to add
  next, or say the word and I'll commit this on a branch.

✻ Sautéed for 25m 15s

───────────────────────────────────────────────────────────────────────────────────────────
❯ commit this on a branch
───────────────────────────────────────────────────────────────────────────────────────────
  ⏵⏵ accept edits on (shift+tab to cycle) · ← for agents              ⧉ In constants.dart

