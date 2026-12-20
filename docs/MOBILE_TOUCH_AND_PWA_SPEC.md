# KIZUNA — Mobile Touch & PWA Specification

- **Web App Manifest:** `public/manifest.webmanifest` (`display: "standalone"`, `orientation: "landscape"`, `start_url: "/KIZUNA.html"`)
- **Primary Viewport Constraint:** Dark Medieval Fantasy / Mystical Sci-Fi readability (`0` blur filters, crisp CSS hairline UI, scaled integer canvas coordinates).

---

## 1. Landscape Safe-Area & Virtual Controls Spec (Scaffold for Mobile Phase)

1. **Landscape Lock & Safe Area:**
   - Honor `env(safe-area-inset-left)` / `env(safe-area-inset-right)` notch margins so left movement stick and HUD boss health bar never clip under rounded bezels.
   - Maintain clear central dodge sightline (`>= 65%` unobstructed canvas area matching Title screen clarity).
2. **Twin-Touch Control Mapping (Passive Auto-Signature Preserved):**
   - **Left Floating Thumbstick:** Analog directional vector `(mx, my)` clamped to `[-1, 1]` with `12%` deadzone (`gamepad/touch` unified into movement input).
   - **Right Primary Action (`DASH`):** Large thumb-reachable Dash button mapped directly to the canonical `dash` buffer (`SPACE` equivalent, `0.7s` cooldown indicator + gold charge ring).
   - **No Manual Signature Button:** Automatic Signature casting remains passive whenever an enemy enters weapon range (`autoSignaturesCast`), keeping mobile thumb ergonomics clean.
   - **Context Interact & Potion:** Appear strictly when in proximity of Sanctuary Shopkeeper, Summoning Stones, Signs, or when potion charges `> 0`.

## 2. Offline PWA Cache Boundary

- **Pre-Cache Safe Assets:** `KIZUNA.html`, `public/manifest.webmanifest`, `src/game/*.mjs`, `src/shared/*.mjs`, `src/engine/*.mjs`, and downloaded `.kpack.json` packs.
- **Strict Network-Only Exclusions (Never Cache in Service Worker):** `/ws/lan`, `/api/coop/*`, `/api/firebase-config`, `/api/studio/*`, and Firebase Auth/Firestore endpoints.
- **External Mobile Gate:** Verify 60 Hz touch latency, thermal stability, and notch safe-area layout on physical iOS Safari & Android Chrome hardware prior to mobile store packaging.
