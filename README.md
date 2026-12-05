# VistaWasm
Run Full Vista in Browser

Experimental browser-based x86 virtual machine using v86 and WebAssembly. Target: Windows Vista SP2 x86. Vista boot compatibility is not yet verified.

## Development

Use Node.js 22 or newer and npm. Run `npm install` and `npm run dev`. The prototype loads user-selected installation media locally; do not commit Windows binaries or disk images.

## Milestones

1. Boot firmware and a small test OS.
2. Test Vista installation and record failures.
3. Persistent virtual disk storage.
4. Investigate accelerated graphics and Aero.

Guest networking is disabled by default. Browser isolation is not an absolute security guarantee. Upstream: https://github.com/copy/v86.
