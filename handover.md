# CleanFrame — handover (cebonet fork, 2019 Tizen 5.0 Frame)

Last updated 2026-10-24. This is a working handover for continuing CleanFrame on this
machine and TV. It contains **no secrets** — device IDs, IP addresses, serials,
certificate files/passwords, the SDK and signed widgets live in ignored `.local/` and
`~/SamsungCertificate/`. The detailed private log is `.local/setup-record.md`.

## What this is

Upstream CleanFrame (`origin` = `nthnclrk/CleanFrame`) targets a 2024 Tizen 9.0 Frame.
This fork adapts it to install and run on a **2019 Samsung The Frame, Tizen 5.0**, and
adds a Samsung Home shortcut and brand-colour app tiles. See `docs/cebonet-tv.md` for the
full per-TV write-up.

## Current status (done)

- CleanFrame is **signed, installed and running** on the TV with its own app identity.
- All changes are **committed and pushed to the fork** (`fork` = `git@github.com:cebonet/CleanFrame.git`, branch `main`, through commit `18e3623`). `origin`/upstream was never pushed to.
- `npm run check`, the public-font browser suite (344 checks) and `npm run check:public` pass.

## The TV (non-sensitive)

| Item | Value |
| --- | --- |
| Model | Samsung 65" The Frame, QE65LS03RAUXXC (`19_MUSEM_FRAME`, LS03R) |
| Firmware | T-MSMDEUC-1500.9 |
| Platform | Tizen 5.0, ARMv7 / 32-bit; `secure_protocol` on, `sdbd` root off, arbitrary shell refused |
| App identity | package `s5HBZgJoOn`, app `s5HBZgJoOn.CleanFrame`, `required_version` 5.0 |

Sensitive values (DUID, TV/PC IPs, serial, cert paths) are in `.local/setup-record.md`.

## Git

- `fork` → `git@github.com:cebonet/CleanFrame.git` (SSH, authenticates as `cebonet`). Push: `git push fork main`.
- `origin` → upstream `nthnclrk/CleanFrame` (HTTPS). **Do not push here** without explicit instruction.
- `handover.md` (this file) is intentionally **not committed** yet — create a commit only if asked.

## Code changes made (all on `main`)

1. **Tizen 5.0 compatibility**
   - `app/config.xml`: own identity + `required_version="5.0"`.
   - `app/style.css`: `inset` shorthand expanded to longhand (older engine).
   - `app/compat.js`: runtime feature-detects flex `gap`; adds `html.no-flex-gap` only when absent.
   - `app/legacy-gap.css`: generated margin fallbacks. **Regenerate after any `style.css` change:** `node scripts/build-legacy-css.mjs` (do not hand-edit).
   - `app/index.html`: loads `compat.js` (before app) and `legacy-gap.css` (after `style.css`).
2. **Catalogue for this TV**
   - Prime Video launch id → `evKhCgZelL.AmazonIgnitionLauncher2` (in `main.js`, `device.js`, `check-browser.mjs`, `check-performance.mjs`).
   - Default Home = installed apps; `DEFAULT_HOME` in `main.js`.
3. **Samsung Home tile** (`main.js`): system pseudo-app `samsung` → `FrameDevice.home` (`com.samsung.tv.csfs`); first on Home; re-addable via editor; one-time migration (`clean()` + `sys1` flag in `serialise()`) adds it to modern saved layouts.
4. **Brand-colour tiles** (`main.js` `BRAND_TILES`/`markHtml`/`appMark`, `style.css` `.chip*`): rounded brand-coloured tiles; native icons as square rounded tiles (contain, no crop).
5. **Dock sizing** (`main.js` `dockGeom`): fits 6 tiles snugly, scrolls at 7+.
6. **Docs**: `docs/cebonet-tv.md`.

## Build / sign / install (what actually works on this machine)

Tools: workspace SDK at `.local/tizen-sdk` (data `.local/tizen-sdk-data`), bundled JDK at
`~/.package-manager/jdk`. Signing profile `CleanFrameTV` in
`.local/tizen-sdk-data/profile/profiles.xml`; certs in `~/SamsungCertificate/CleanFrameTV`
(keep `author.p12` + its password to update in place). `scripts/package.py` assumes a
different cert layout and is **not** used here; use the steps below.

```sh
# 1. unsigned widget (public fonts only — no proprietary fonts present)
python3 -c "import sys; sys.path.insert(0,'scripts'); from pathlib import Path; \
from font_assets import write_widget_archive; \
write_widget_archive(Path('dist/CleanFrame-unsigned.wgt'), include_private=False)"

# 2. sign (outputs under .local/tizen-sdk/tools/ide/bin/dist/signed; then move it)
.local/tizen-sdk/tools/ide/bin/tizen package -t wgt -s CleanFrameTV \
  -o dist/signed -- dist/CleanFrame-unsigned.wgt < /dev/null
mv .local/tizen-sdk/tools/ide/bin/dist/signed/CleanFrame-unsigned.wgt dist/CleanFrame.wgt
rm -r .local/tizen-sdk/tools/ide/bin/dist

# 3. install + launch (device.json holds the TV host)
python3 scripts/tv.py install
python3 scripts/tv.py launch
```

Connect/inspect directly: `.local/tizen-sdk/tools/sdb connect <TV_IP>:26101`,
`sdb -s <TV_IP>:26101 capability | applist | shell 0 getduid`.

## Dev / test

- Preview (public fonts): `npm run dev:public` → http://localhost:4795/home/ (arrows/Enter/Esc mirror the remote).
- Source checks: `npm run check`. Browser suite: `CLEANFRAME_PUBLIC_FONTS=1 npm run check:browser`. Public cleanliness: `npm run check:public`.
- During this work, old-engine layout was checked against an archived **Chromium 63** build with a per-element diff harness in the session scratchpad — **that scratchpad is ephemeral and now gone**. Re-create if needed; it is not required for normal work.

## Environment quirks (Fedora, not Samsung's supported Ubuntu)

- SDK + Certificate Manager + cert add-on were installed by hand (checksums verified) because the installers run an Ubuntu/Fedora package pre-check and bundle an `unzip` needing `libbz2.so.1.0`. For those GUI/package-manager steps a shim was used: `ln -s /usr/lib64/libbz2.so.1.* <dir>/libbz2.so.1.0` then `LD_LIBRARY_PATH=<dir>`. **Normal build/sign/install (tizen CLI + sdb) does NOT need the shim.**
- Certificate Manager is a separate program under `.local/tizen-sdk/tools/certificate-manager` (the Tools menu launches it); the Samsung cert plugin is registered in its `bundles.info` (`.orig` kept).

## Native Home / startup — reviewed, NOT pursued

Reviewed and found **incompatible** with this TV (see `docs/cebonet-tv.md`): helper is
.NET 6 (TV is Tizen 5.0), needs undocumented native Home APIs + a command-injection as
SDK user 901, firmware-guarded to the reference. Making it run = a new exploit on an
untested model with a real brick risk → **stop**. **A safe sandboxed app cannot reassign
the physical Home button** — that is a firmware privilege, not an app capability.

**Update 2026-10-24:** the read-only probe was run. The documented `appinstall tpk`
foothold is rejected on `T-MSMDEUC-1500.9`: `sdb shell 0 id` → `closed`, and the exact
`new2.tpk`…`.tpk` payload returns `closed` in ~0.10 s. A timing probe (`/bin/true` vs
`/bin/sleep 2`) showed a −0.003 s delta, so the injected command never ran. `sdb pull`
is refused and `sdb dlog` is closed, so there is no read-back channel either. No
Home/startup settings were changed. A no-write research plan (offline firmware analysis,
helper design, baseline and rollback gates) is in `.local/native-home/plan.md`.

## Open items

- **Native Home reassignment:** blocked, and now researched to a conclusion. The
  `appinstall` path does interpolate the filename unquoted into a `sh -c` line, but the
  vector is unreachable: the validator blacklists space, `$`, backtick, `|`, `&`, newline
  and `..`, and `sdbd` separately truncates the command at `;`. Only `(`, `)` and `;` reach
  the shell, and none can start a second command. The official `T-MSMDEUC-1500.9` image is
  verified genuine but AES-encrypted with a key wrapped for Samsung's internal MuseM RSA key
  (all 10 public keys fail; all 8 partitions are full-entropy ciphertext). Offline analysis
  is a dead end too. See `.local/native-home/plan.md` and `.local/firmware/analysis.md`.
  Do not write Home/startup values without a query and a tested restore.
- **Autorun / boot into CleanFrame:** already configured by the owner (2026-10-24). Not
  verified by the agent; recorded as owner-reported. Home still goes to Samsung Home.
- **Back up** `~/SamsungCertificate/CleanFrameTV` + its password — required to update the
  app in place later.
- `handover.md` and `.local/*` are not in git by design.
