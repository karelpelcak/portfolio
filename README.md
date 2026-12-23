# karelpelcak.eu

React + TypeScript + Vite, balíčky přes Bun, hosting na Cloudflare Workers (statické soubory).

| Příkaz | Co dělá |
| --- | --- |
| `bun install` | nainstaluje závislosti |
| `bun dev` | vývojový server |
| `bun run lint` | kontrola kódu |
| `bun run build` | produkční build do `.cloudflare/output/` |
| `bun run preview` | build a lokální náhled v prostředí Cloudflare |
| `bun run deploy` | build a nasazení na Cloudflare |

Před prvním nasazením se přihlas přes `bunx cf auth login`.
Název Workeru a další nastavení jsou ve `cloudflare.config.ts`.

## Jak je to postavené

- `src/content.ts`: texty, projekty, stack a odkazy
- `link.html`, `src/Links.tsx`, `src/linkList.ts`: stránka /link s odkazy
- `src/App.tsx`, `src/Lift.tsx`: obsah stránky a výtah z The Endless Floor
- `src/world/`: 3D scéna v three.js
  - `tech.ts`: kostky (název, barva, logo)
  - `formations.ts`: co se z kostek a skla skládá v jednotlivých scénách
  - `breakout.ts`: hra
  - `backdrop.ts`: pozadí a jméno, barvy scén jsou v `palettes`
