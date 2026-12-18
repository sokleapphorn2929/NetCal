# NetCal — Network Engineering Lab & Calculators

A stateless (no-backend, no-database) client-side web application for entry-level networking students to practice **VLSM subnetting**, **PoE switch power budgeting**, and **guided OSI Layer 1–7 troubleshooting**, enhanced with an interactive **3D network visualizer** and full **English (`EN`) / Khmer (`ខ្មែរ`)** bilingual support.

---

## Features

- **VLSM & Subnet Planner (`useVlsmCalculator`)**
  - Accepts a base CIDR block (e.g., `10.20.0.0/16`) and dynamic segments with required host counts, growth buffer `%`, and reserved IPs.
  - Automatically sorts largest-first to compute optimal subnet CIDRs, masks, usable IP ranges, gateway suggestions, DHCP pool ranges, and remaining free CIDR blocks.
  - Surfaces inline validation for invalid CIDRs, host-bit normalization, tight headroom, and exhausted address space.
  - One-click **Copy Summary (Markdown)** and **JSON** export.

- **PoE Switch Budget Calculator (`usePoeCalculator`)**
  - Switch wattage presets (`120W`, `240W`, `370W`, `740W`, or `Custom`) with configurable port counts.
  - Endpoint catalog quick-add (Wi-Fi APs, IP Cameras, VoIP Phones, Intercoms) with per-port wattage, quantity, and cold-boot/IR surge `%`.
  - Dual-layer utilization gauge (steady vs. peak surge) with port-limit and overload warnings.

- **Guided OSI Troubleshooting Lab (`Layer 1–7`)**
  - 5 realistic fault tickets covering PoE power exhaustion, VLAN trunk pruning, subnet mask/gateway mismatch, DNS service crash, and shadowed firewall ACLs.
  - Step-by-step diagnostic evidence inspection (`show power inline`, `show interfaces trunk`, `ipconfig /all`, `nslookup`, `show access-lists`), optional coach hints, and instant post-incident debriefs.

- **DevOps Practice Lab (`Docker, CI/CD, Kubernetes & Linux`)**
  - 4 hands-on DevOps debugging labs (Docker Compose bridge `502`, CI/CD missing env & leaked secret, Kubernetes Service `selector`/`targetPort` mismatch, and Linux `ENOSPC` full `/var/log` disk).
  - Includes an interactive CLI practice terminal (`docker ps`, `ci status`, `kubectl get endpoints`, `df -h`, `journalctl`), manifest/config inspection, and 3D stack visualization.

- **Interactive 3D Network Visualizer (`Three.js`)**
  - Embedded live 3D topologies in all three workspaces with orbit, zoom, pan, animated packet/power pulses, and a **Fault State / Preview Fixed** comparison mode in the Troubleshooting Lab.
  - Clicking any 3D device opens a plain-language **Beginner Role Guide**, **Live Status**, and **Learner Tip**.

- **Bilingual UI & Theme Support**
  - Instant **English (`EN`) / Khmer (`ខ្មែរ`)** language switcher and **Dark / Light** theme toggle persisted in `localStorage`.

---

## Prerequisites

- **Node.js** `v18+` (verified with `v22.22.1`)
- **npm** `v9+` (verified with `9.2.0`)
- A modern browser with **WebGL** enabled (for the interactive 3D topology view; falls back gracefully if WebGL is unavailable).

---

## Installation & Setup

1. **Clone or open the project directory**

   ```bash
   cd NetCal
   ```

2. **Install dependencies**

   ```bash
   npm install
   ```

3. **Start the development server**

   ```bash
   npm run dev
   ```

   Vite will print the local URL (typically `http://localhost:5173`). Open it in your browser.

---

## Available Scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Starts the Vite hot-reload development server. |
| `npm run build` | Builds the static production bundle into `dist/`. |
| `npm run preview` | Serves the production `dist/` build locally for verification. |
| `npm test` | Runs the Vitest unit test suite (`vitest run`). |

---

## Production Build & Static Deployment

Because NetCal is 100% client-side with zero backend or database requirements, you can host the generated `dist/` folder on any static hosting provider (GitHub Pages, Netlify, Vercel, Cloudflare Pages, Nginx, or Apache):

```bash
npm run build
npm run preview
```

---

## Project Structure

```text
NetCal/
├── index.html
├── package.json
├── vite.config.js
└── src/
    ├── App.vue
    ├── main.js
    ├── style.css
    ├── components/
    │   ├── devops/
    │   │   ├── DevOpsDebriefPanel.vue
    │   │   ├── DevOpsLabList.vue
    │   │   ├── DevOpsTerminalSim.vue
    │   │   └── DevOpsWorkspace.vue
    │   ├── layout/
    │   │   ├── AppShell.vue
    │   │   ├── LanguageToggle.vue
    │   │   ├── NavSidebar.vue
    │   │   ├── StatusBadge.vue
    │   │   └── ThemeToggle.vue
    │   ├── poe/
    │   │   ├── PoeBudgetGauge.vue
    │   │   ├── PoeCalculator.vue
    │   │   └── PoeDeviceList.vue
    │   ├── three/
    │   │   └── NetworkScene3D.vue
    │   ├── troubleshooting/
    │   │   ├── DebriefPanel.vue
    │   │   ├── EvidenceInspector.vue
    │   │   ├── TicketList.vue
    │   │   └── TroubleshootWorkspace.vue
    │   └── vlsm/
    │       ├── AddressSpaceBar.vue
    │       ├── SubnetAllocationTable.vue
    │       ├── SubnetSegmentForm.vue
    │       └── VlsmPlanner.vue
    ├── composables/
    │   ├── __tests__/
    │   │   └── calculators.test.js
    │   ├── useClipboardExport.js
    │   ├── useI18n.js
    │   ├── useNetwork3DData.js
    │   ├── usePoeCalculator.js
    │   ├── useTheme.js
    │   └── useVlsmCalculator.js
    ├── data/
    │   ├── locales/
    │   │   ├── en.js
    │   │   └── km.js
    │   ├── devopsScenarios.js
    │   ├── poePresets.js
    │   └── troubleshootingScenarios.js
    └── utils/
        └── network3dModels.js
```

---

## Tech Stack

- **Vue 3** (`<script setup>` Composition API)
- **Vite** (`@vitejs/plugin-vue`)
- **Tailwind CSS v4** (`@tailwindcss/vite`)
- **Three.js** (`three`) for interactive 3D topologies
- **Lucide Icons** (`lucide-vue-next`)
- **Vitest** (`vitest`) for unit tests

---

## Local Storage Keys

All user convenience state is stored locally in the browser (`localStorage`) and can be reset anytime via the UI reset buttons or by clearing site data:

- `netcal:active-tab` — Last active workspace tab
- `netcal:theme` — Light or dark mode preference
- `netcal:locale` — Selected language (`en` or `km`)
- `netcal:vlsm-state` — Saved base CIDR and segments
- `netcal:poe-state` — Saved switch preset and powered endpoints
- `netcal:solved-tickets` — Completed troubleshooting ticket IDs
- `netcal:completed-devops-labs` — Completed DevOps practice lab IDs
