# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Purpose

A web UI for managing raised garden beds, hosted as a panel in Home Assistant. Built with Vite + vanilla TypeScript, no runtime framework.

## Commands

```bash
npm run dev      # dev server (hot reload)
npm run build    # tsc + vite build → dist/
npm run preview  # serve the dist/ build locally
```

## Deployment

### Option A — Synology NAS + HA Webpage panel (recommended)

1. `npm run build`
2. Copy `dist/` contents to a folder served by Web Station (e.g. `/volume1/web/garden-ui/`)
3. Ensure the folder is accessible at `http://<nas-ip>/garden-ui/`
4. In Home Assistant, add a **Webpage** dashboard panel pointing at that URL (Settings → Dashboards → Add Panel → Webpage), or add to sidebar via `configuration.yaml`:

```yaml
panel_iframe:
  garden:
    title: Garden
    icon: mdi:sprout
    url: http://<nas-ip>/garden-ui/
```

> `panel_iframe` was deprecated in HA 2024.4 for local integrations but still works for external URLs. Alternatively use a Lovelace Webpage card.

### Option B — Home Assistant `/config/www/` (simpler, no NAS needed)

1. `npm run build`
2. Copy `dist/` → `/config/www/garden-ui/` on the HA host
3. Add to `configuration.yaml`:

```yaml
panel_custom:
  - name: garden-ui
    sidebar_title: Garden
    sidebar_icon: mdi:sprout
    url_path: garden
    module_url: /local/garden-ui/index.html
    iframe: true
```

`vite.config.ts` sets `base: './'` so all asset paths are relative — required for the HA iframe context and for serving from a subdirectory on the NAS.

### Migrating data between hosts

Bed and plant data lives in the **browser's `localStorage`** under key `garden-ui-v2`. It is origin-scoped, so switching hosts means starting fresh unless you manually transfer it:

```js
// In the browser console on the OLD URL — copies data to clipboard:
copy(localStorage.getItem('garden-ui-v2'))

// In the browser console on the NEW URL — paste your data:
localStorage.setItem('garden-ui-v2', '<paste>')
```

## Architecture

All state is persisted in `localStorage` under key `garden-ui-v2` as an `AppState` object. Key `garden-ui-v1` (single-bed format) is automatically migrated on first load.

| File | Role |
|------|------|
| `src/plants.ts` | Static plant library — 24 plants with spacing, emoji, color, description |
| `src/store.ts` | `AppState` (multiple beds) load/save/update from localStorage |
| `src/grid.ts` | Renders the bed grid; cols/rows/aspect-ratio driven by the active `Bed` |
| `src/modal.ts` | Slot editor — returns `Promise<ModalResult>` (save/clear/cancel) |
| `src/bedModal.ts` | Bed create/edit modal — name, dimensions, cols×rows |
| `src/main.ts` | Wires everything: library, bed switcher, cell clicks |
| `src/style.css` | All styles; earthy palette via CSS custom properties in `:root` |

### State shape

```typescript
AppState { beds: Bed[], activeBedId: string }
Bed      { id, name, cols, rows, widthInches, heightInches, slots: SlotData[] }
SlotData { plantTypeId, plantedDate, notes }
```

Cell index within a bed = `row * cols + col`. Bed aspect ratio is rendered as `widthInches / heightInches`.

### Adding plants

Add entries to the `PLANTS` array in `src/plants.ts`. `recommendedCells` is shown in the spacing hint inside the slot modal — set it based on the plant's spacing relative to the bed's cell size.
