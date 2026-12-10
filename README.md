# Nspire Web CAS

A TI-Nspire-style notebook that runs in your browser: a notes editor with inline math boxes, a symbolic CAS console, and `.tns` import and export.

**Use it online:** <https://ed13s.github.io/nspire-web/>

Everything runs in your browser. There is no account and nothing to install. For a fuller calculator, see [CAS-OS](https://ed13s.github.io/cas-os/).

## What's real and what's a known gap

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

<!-- more-tools:start -->
## More free tools

Everything below runs in your browser with nothing to install. My main site is <https://ed13s.github.io/>.

| Tool | What it does |
|---|---|
| [MakeSpec](https://ed13s.github.io/MakeSpec/) | Turn a project idea into a build plan, 3D model, circuit and code |
| [WireFrame](https://ed13s.github.io/WireFrame/) | Circuit editor with a breadboard view and simulator |
| [ONYX](https://ed13s.github.io/ONYX/) | Study vault with notes, equations, mind maps and an AI tutor |
| [Monash Prep Course](https://ed13s.github.io/Course/) | Free maths and physics course for first-year engineering and CS |
| [Study Guide](https://ed13s.github.io/WB/) | Interactive Systems Engineering and Physics 3&4 revision (needs the access phrase) |
| [MathQuest](https://ed13s.github.io/RS/) | 30-module maths catch-up course |
| [Circular Functions Course](https://ed13s.github.io/page/) | Methods revision on circular functions |
| [CAS-OS](https://ed13s.github.io/cas-os/) | TI-Nspire-style calculator in the browser |
| [Nspire Web CAS](https://ed13s.github.io/nspire-web/) | Notes and CAS console with .tns files |
| [Parts Generator](https://ed13s.github.io/Parts-Generator/) | Make Fritzing and KiCad parts from a description |
| [Part Doctor](https://ed13s.github.io/doc/) | Check and repair Fritzing parts |
| [Enclosure Generator](https://ed13s.github.io/Enclosure-Generator/) | AI-made 3D-printable cases |
| [Exam Timer](https://ed13s.github.io/Exam-Timer/) | Reading and writing time countdown |
| [Invoice Generator](https://ed13s.github.io/INV/) | Build invoices from items and saved clients |
| [Invoice Creator](https://ed13s.github.io/invoice/) | Turn trip messages into invoice lines |
| [Temp Mail](https://ed13s.github.io/tempmail/) | Disposable email inbox |
<!-- more-tools:end -->

## Licence

All rights reserved. You may use this through the link above, or open an unmodified copy on your own device for personal use. You may not copy, modify, host or redistribute it. Suggestions are welcome: [open an issue](https://github.com/Ed13S/nspire-web/issues). Full terms in [LICENSE](LICENSE).
