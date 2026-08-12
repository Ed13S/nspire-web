# Nspire Web CAS

Browser-based TI-Nspire-style notebook: Notes editor with inline math boxes,
a symbolic CAS console, and .tns import/export. Runs entirely client-side —
no backend, deployable as a static site on GitHub Pages.

## Run locally

    npm install
    npm run dev

## Deploy to GitHub Pages

1. Push this repo to GitHub as `nspire-web` (or update `base` in vite.config.ts
   to match your repo name — it must be `/your-repo-name/`).
2. In the repo Settings → Pages, set Source to "GitHub Actions".
3. Push to `main`. The included workflow (.github/workflows/deploy.yml)
   builds and deploys automatically.

## What's real vs. what's a known gap

This was built from a spec that called for Giac (C++ CAS, used by GeoGebra)
and Luna (TI's binary/DES compiler) compiled to WebAssembly. Neither is
available as an installable package, and compiling them from source needs a
full emscripten toolchain plus TI's proprietary signing logic — not
achievable in this build. Substitutions:

- CAS engine: Algebrite (npm package) instead of Giac. Handles algebra,
  calculus (integral, d), simplification, factoring, matrices. Different
  syntax dialect than Giac in places — see src/engine/astParser.ts for the
  LaTeX -> Algebrite mapping that's implemented.
- .tns binary format: src/tns/tnsHeaderPatch.ts implements the real
  *TIMLP/TIPD <-> PK\x03\x04/PK\x05\x06 signature patching from the spec, so
  plain-XML-era .tns files round-trip correctly. What's missing is the OS
  3.x+ binary XML compression + DES encryption layer (normally done by TI's
  Luna compiler). This means:
  - Import: files using OS 3.x+ encryption will fail to parse — the app
    reports this clearly rather than silently corrupting data.
  - Export: produced .tns files are plain XML in a header-patched ZIP. They
    will re-import into this app and may open in older/plain-XML-tolerant
    readers, but are NOT guaranteed to be accepted by a physical calculator
    running OS 3.x+. This has not been verified against real hardware —
    test with an old/expendable file first, not coursework.

If real hardware compatibility turns out to matter, the next step would be
porting Luna (a C project) to WASM via emscripten — a separate, larger effort
than what's in this build.

## Structure

    src/
      tns/            .tns binary patching, XML (un)packing
      engine/         CAS worker (Algebrite) + syntax translation
      store/          Zustand global document/symbol-table store
      components/
        workspace/    Dockview panel layout
        widgets/      Notes editor, CAS console
        math/         MathLive-backed math input field
