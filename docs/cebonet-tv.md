# Fork TV: 2019 Samsung The Frame (Tizen 5.0)

This fork runs CleanFrame on a different TV from the upstream reference. Where
`docs/tv-status.md` describes the maintainer's 2024 Tizen 9.0 set, this file records
the adaptations made for a 2019 Frame. Non-sensitive identity only: device IDs,
network addresses, serial numbers, certificates, the SDK and signed widgets stay in
ignored `.local/` and `~/SamsungCertificate/` and are never committed.

## Hardware and platform

| Item | This TV |
| --- | --- |
| Model | Samsung 65" The Frame, **QE65LS03RAUXXC** (internal `19_MUSEM_FRAME`, LS03R) |
| Firmware | **T-MSMDEUC-1500.9** |
| Platform | **Tizen 5.0**, ARMv7 / 32-bit; developer profile `tv` / `tv-samsung` |
| Developer access | SDB over `:26101`; `secure_protocol` enabled, `sdbd` root disabled; arbitrary shell refused |

The reference TV is QA55LS03DAWXXY on T-PTMDUABC-0090-2130.0 / Tizen 9.0. Matching
"The Frame" alone does not imply compatibility; this TV is five years older.

## App identity

Independent identity generated with the official SDK (not the maintainer's):

- Package: `s5HBZgJoOn`
- Application: `s5HBZgJoOn.CleanFrame`
- Display name: `CleanFrame`, `required_version` **5.0**

The author certificate and signing profile are this owner's own and live outside the
repo. Keep the author certificate to update the app in place later.

## Adaptations for the older web engine

The 2019 Frame's browser predates several CSS features used by the 0.6 UI. Verified
against a Chromium 63 build (close to this TV's engine) alongside a current engine:

- **`inset` shorthand** expanded to `top/right/bottom/left` longhand in `app/style.css`.
- **Flex `gap`** is unsupported. `app/compat.js` feature-detects it at runtime and, only
  when absent, enables `app/legacy-gap.css`, which reproduces the same spacing with
  margins. Modern engines ignore the fallback. Regenerate it after any `style.css`
  change with `node scripts/build-legacy-css.mjs` (derived from `style.css`; do not edit
  by hand).
- `app/index.html` loads `compat.js` before the app and `legacy-gap.css` after `style.css`.

Keep runtime JavaScript ES5-compatible, as the upstream docs require.

## App catalogue and shortcuts for this TV

- **Prime Video** uses this TV's launch ID `evKhCgZelL.AmazonIgnitionLauncher2`
  (upstream default `org.tizen.primevideo` is not this TV's id).
- **Default Home** is the apps installed here: Netflix, Disney+, YouTube, Apple TV,
  Prime Video, plus a **Samsung Home** shortcut tile.
- **Samsung Home tile** is a system shortcut (not an installed app) that opens
  `com.samsung.tv.csfs`. It is first on Home by default, re-addable from the editor, and
  a one-time migration surfaces it on layouts saved before it existed.

Other installed apps (DR TV, Plex, Smart IPTV, Rakuten TV, SkyShowtime, Spotify, etc.)
are added from the in-app editor and use the TV's own icons.

## Appearance changes in this fork

- **Brand-colour app tiles**: launcher marks render on rounded, brand-coloured tiles
  (app-store style) instead of a single ink colour. The marks are still the upstream
  monochrome Simple Icons (CC0) / Custom Brand Icons (MIT) paths, recoloured per brand;
  they identify services and are not endorsements. Trademarks remain with their owners.
- **Native app icons** (installed apps) render as square rounded tiles, contained (no
  crop), consistent with the brand tiles.
- **Dock sizing**: the dock fits up to **6** tiles snugly and switches to the scrolling
  layout at 7+.

## Native Home / startup: reviewed, NOT used

The upstream native-Home experiment (`scripts/native-home/`) was reviewed against this
TV and found **incompatible**. It is not used here, and the physical Home button still
opens Samsung's own Home.

- The helper is a **.NET 6** program invoking `/usr/bin/dotnet`; .NET 6 targets Tizen
  6.5+/8.0 and is not expected on this 2019 Tizen 5.0 image.
- It calls TV-native Home APIs (`app_operation_set_current_app`,
  `util_is_appbooting_supported_webapp_byappid`) whose presence/behaviour on Tizen 5.0
  is unverified.
- Its firmware guard is hard-coded to the reference `T-PTMDUABC-0090-2130.0`.
- Execution depends on a command-injection to run as SDK user 901; this TV's `sdbd` is
  more locked down than the reference and the vector is unverified.

Making it run would require rewriting the helper for a different runtime and re-sourcing
native APIs for Tizen 5.0 — a new, unverified method on an untested model, with a real
risk of leaving Home/startup unreachable. Per the setup guide's own rule, this is a stop.
A read-only compatibility probe lives at `.local/native-home/probe.py` (ignored); it
performs no writes and was not run to completion in this environment.

### No-root key-rule carrier: tested, does not work

On 2026-12-07 a signed rule-carrier TPK (`XF86Home → s5HBZgJoOn.CleanFrame`, the
`gtalusan/samsung-tizen-homekey` manifest shape that works on Tizen 5.5) was installed
here and tested from Netflix, YouTube and an HDMI input, before and after a full mains
power cycle. The Home button kept opening Samsung's own Home panel in every case, with
no Smart Hub flash and no hand-off.

Conclusion for this firmware (`T-MSMDEUC-1500.9`): Tizen 5.0 does not honour
app-context rules added by a sideloaded package; Samsung's built-in `key_filter` rule
keeps exclusive priority. The only reported 5.0 success replaced that protected rule
in place, which needs the foothold this route was meant to avoid. The carrier was
left installed but updated to a rule-less 1.0.1 build; this TV's `sdbd` refuses all
uninstall commands (`vd_appuninstall`, `app_uninstall` and the `tizen uninstall`
path all fail), so the hidden service package cannot be removed over SDB. It has no
visible effect and does not appear in the app grid.

The physical Home button therefore still opens Samsung's own Home, and the Samsung
Home tile inside CleanFrame remains the way back.

### Prior art for this model

No public report roots or remaps Home on an LS03R / 2019 Frame. The closest verified
work, recorded as context rather than authorisation:

- **GQ65Q70RGTXZG (2019 Q70R), `T-MSMDEUC-1500.9`** — USB exFAT kernel exploit
  physically verified by `Luminger/samsung-tv-usb-root` (root Bash, UEP bypass,
  root Dropbear). This TV runs the same firmware build and kernel (4.1.10); the Frame
  is not in the verified model list, and its One Connect USB path is untested.
- **QN65Q80RAFXZA (2019 Q80R), `T-MSMAKUC-1500.5`** — rooted and running Vetro
  through a local compatibility port (Vetro issue #35); not supported by stock tooling.
- **QN55LS03AAFXZA (2021 Frame), Tizen 6.0** — rooted via the SVE-2025-50109 SDB
  package-name injection; that injection is filtered out on this TV's Tizen 5.0 `sdbd`.
- **UE55RU7172UXXH, `T-MSLDEUC-1500.9`** — the only 5.0 Home remap on record
  (`chutovkatest`); Muse-L, a different platform family from this TV's Muse.M.

A 2022 Frame Home remap without root is also reported, on a newer Tizen generation
with different native routing.

## Build, sign and install (summary)

Standard flow with the workspace-local SDK and this owner's signing profile:

1. Build the unsigned widget from `app/` (public fonts only).
2. Sign with the official SDK packager and the owner's profile.
3. Install to the TV with `vd_appinstall` and confirm it appears in the installed list.

Exact device commands, the signing profile, the DUID and network addresses are kept in
the ignored private setup record, not here.
