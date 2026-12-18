Build a stateless (no-backend, no-database) web application for entry-level networking students to practice real-world calculations and guided troubleshooting, using \*\*Vue 3 (\`\<script setup\>\` Composition API), Vite, and Tailwind CSS\*\*. All calculations and scenarios must run client-side, with optional URL/JSON export or \`localStorage\` persistence for convenience.


\#\#\# Visual & UI Direction (Modern Observability / Dev-Tool Aesthetic)

- Use a sleek dark-first interface (with a clean light/dark mode toggle) inspired by modern observability and developer tools: crisp 1px borders (\`border-zinc-800\` / \`border-zinc-200\`), subtle surface elevation, high-contrast typography, and tabular monospace numbers (\`tabular-nums font-mono\`) for IPs, CIDR masks, wattage, and utilization metrics.

- Reserve semantic accent colors strictly for system and validation states (\`emerald\` for valid/safe headroom, \`amber\` for tight margin/warning, \`rose\` for overlap/overload/critical fault) rather than decorative rainbow cards.

- Use a clean workspace shell (compact header/sidebar navigation) with a responsive bento-style grid so inputs, live outputs, and validation badges are scannable on both desktop and mobile viewports.

- Include reset/preset actions, instant reactive updates as inputs change, and a one-click "Copy Summary" or "Export JSON/Markdown" button on calculator outputs.


\#\#\# Clean Vue 3 Folder & Component Architecture

Organize the project cleanly so logic is separated from presentation:

- \`src/components/layout/\` — \`AppShell.vue\`, \`NavSidebar.vue\`, \`ThemeToggle.vue\`, \`StatusBadge.vue\`

- \`src/components/vlsm/\` — \`VlsmPlanner.vue\`, \`SubnetSegmentForm.vue\`, \`SubnetAllocationTable.vue\`, \`AddressSpaceBar.vue\`

- \`src/components/poe/\` — \`PoeCalculator.vue\`, \`PoeDeviceList.vue\`, \`PoeBudgetGauge.vue\`

- \`src/components/troubleshooting/\` — \`TroubleshootWorkspace.vue\`, \`TicketList.vue\`, \`EvidenceInspector.vue\`, \`DebriefPanel.vue\`

- \`src/composables/\` — \`useVlsmCalculator.js\` (or \`.ts\`), \`usePoeCalculator.js\`, \`useClipboardExport.js\`, \`useTheme.js\`

- \`src/data/\` — \`poePresets.js\`, \`troubleshootingScenarios.js\` (static structured data for 4–5 realistic fault tickets)


\#\#\# Core Modules (Stateless Client-Side)

1. \*\*VLSM & Subnet Planner (\`useVlsmCalculator\`):\*\*

   - Input a base CIDR block (e.g., \`10.20.0.0/16\`) and a dynamic list of network segments (LAN, Wi-Fi, CCTV, Servers, Guest) with required hosts, growth buffer %, and reserved IPs (gateway/DHCP).

   - Automatically compute optimal VLSM subnets, subnet masks, network/broadcast addresses, usable IP ranges, default gateway suggestions, and remaining address space.

   - Surface clear inline validation for invalid CIDR, overlapping blocks, exhausted address space, or tight headroom.

2. \*\*PoE Switch Budget Calculator (\`usePoeCalculator\`):\*\*

   - Select a switch wattage preset (\`120W\`, \`240W\`, \`370W\`, \`740W\`, or custom watts) and add endpoints (Access Points, IP Cameras, IP Phones) with per-device wattage, quantity, and startup/peak surge factor.

   - Display total allocated wattage, remaining headroom, a visual utilization bar/gauge, and overload or near-capacity warnings.

3. \*\*Guided Troubleshooting Simulator (OSI Layer 1–7):\*\*

   - Load 4–5 realistic entry-level fault tickets from \`src/data/troubleshootingScenarios.js\` featuring non-technical user symptoms (e.g., "Finance Wi-Fi feels dead and cameras keep dropping") plus a compact topology summary.

   - Allow learners to inspect diagnostic evidence step-by-step (physical link/port status, VLAN/trunk config, IP/DHCP/ARP/gateway/DNS checks, firewall/ACL logs) and optionally reveal hints.

   - Let them submit a root cause and remediation action, then display an instant debrief showing systematic OSI ordering, key clues, and common pitfalls.


\#\#\# Technical Expectations

- Use clean reactive state (\`ref\`, \`computed\`) with zero unnecessary external state libraries.

- Keep calculation logic pure inside composables so it is easy to test or reuse later if a backend is ever added.

- Provide complete, runnable code with clear Tailwind utility styling and zero placeholder stubs.
