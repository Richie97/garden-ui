import './style.css'
import {
  loadState,
  saveState,
  getActiveBed,
  setActiveBed,
  addBed,
  updateBedConfig,
  deleteBed,
  updateSlot,
  clearSlot,
  type AppState,
} from './store'
import { PLANTS } from './plants'
import { renderGrid } from './grid'
import { openSlotModal } from './modal'
import { openBedModal } from './bedModal'

let state: AppState

// ─── Plant library ────────────────────────────────────────────────────────

function renderLibrary(): void {
  const list = document.getElementById('plant-list')!
  list.innerHTML = PLANTS.map(
    (p) => `
    <div class="plant-item" data-id="${p.id}">
      <span class="plant-item-emoji" aria-hidden="true">${p.emoji}</span>
      <div class="plant-item-info">
        <div class="plant-item-name">${escapeHtml(p.name)}</div>
        <div class="plant-item-desc">${escapeHtml(p.description)}</div>
      </div>
      <span class="plant-item-spacing" title="Recommended spacing">${p.spacingInches}"</span>
    </div>
  `,
  ).join('')
}

function setupSearch(): void {
  const input = document.getElementById('plant-search') as HTMLInputElement
  input.addEventListener('input', () => {
    const q = input.value.toLowerCase().trim()
    document.querySelectorAll<HTMLElement>('.plant-item').forEach((item) => {
      const name = item.querySelector('.plant-item-name')!.textContent!.toLowerCase()
      item.style.display = name.includes(q) ? '' : 'none'
    })
  })
}

// ─── Bed header (switcher + actions) ─────────────────────────────────────

function renderBedHeader(): void {
  const header = document.getElementById('bed-header')!
  const bed = getActiveBed(state)
  const occupied = bed.slots.filter((s) => s.plantTypeId !== null).length

  header.innerHTML = `
    <div class="bed-header-top">
      <div class="bed-selector-row">
        <select id="bed-select" class="bed-select" aria-label="Select bed">
          ${state.beds
            .map(
              (b) =>
                `<option value="${b.id}" ${b.id === state.activeBedId ? 'selected' : ''}>${escapeHtml(b.name)}</option>`,
            )
            .join('')}
        </select>
        <button class="btn-icon" id="btn-edit-bed" title="Edit bed settings" aria-label="Edit bed">
          <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">
            <path d="M11.5 2.5a1.41 1.41 0 0 1 2 2L5 13H3v-2L11.5 2.5z"/>
          </svg>
        </button>
        <button class="btn-icon btn-icon-danger" id="btn-delete-bed" title="Delete bed" aria-label="Delete bed"
          ${state.beds.length <= 1 ? 'disabled' : ''}>
          <svg width="13" height="13" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">
            <polyline points="2 4 14 4"/>
            <path d="M5 4V2h6v2M6 7v5M10 7v5"/>
            <path d="M3 4l1 10h8l1-10"/>
          </svg>
        </button>
        <button class="btn btn-sm btn-outline" id="btn-add-bed">+ New Bed</button>
      </div>
      <span class="bed-stats">${occupied} / ${bed.slots.length} slots planted</span>
    </div>
    <p class="bed-subtitle">Click any cell to assign or edit a plant</p>
  `

  header.querySelector('#bed-select')!.addEventListener('change', async (e) => {
    state = setActiveBed(state, (e.target as HTMLSelectElement).value)
    await saveState(state)
    renderBedHeader()
    renderBed()
  })

  header.querySelector('#btn-edit-bed')!.addEventListener('click', async () => {
    const result = await openBedModal(getActiveBed(state))
    if (result.action === 'save') {
      state = updateBedConfig(state, state.activeBedId, {
        name: result.name,
        cols: result.cols,
        rows: result.rows,
        widthInches: result.widthInches,
        heightInches: result.heightInches,
      })
      await saveState(state)
      renderBedHeader()
      renderBed()
    }
  })

  header.querySelector('#btn-delete-bed')!.addEventListener('click', async () => {
    const bed = getActiveBed(state)
    if (!confirm(`Delete "${bed.name}"? All planting data will be lost.`)) return
    state = deleteBed(state, state.activeBedId)
    await saveState(state)
    renderBedHeader()
    renderBed()
  })

  header.querySelector('#btn-add-bed')!.addEventListener('click', async () => {
    const result = await openBedModal()
    if (result.action === 'save') {
      state = addBed(state, result.name, result.cols, result.rows, result.widthInches, result.heightInches)
      await saveState(state)
      renderBedHeader()
      renderBed()
    }
  })
}

// ─── Bed grid ─────────────────────────────────────────────────────────────

function renderBed(): void {
  const bed = getActiveBed(state)

  const labelTop = document.getElementById('bed-label-top')
  const labelSide = document.getElementById('bed-label-side')
  if (labelTop) labelTop.textContent = `${bed.heightInches} inches`
  if (labelSide) labelSide.textContent = `${bed.widthInches} inches`

  const container = document.getElementById('bed-container')!
  renderGrid(container, bed, handleCellClick)
}

async function handleCellClick(index: number): Promise<void> {
  const bed = getActiveBed(state)
  const result = await openSlotModal(index, bed.cols, bed.slots[index])
  if (result.action === 'save') {
    state = updateSlot(state, bed.id, index, result.slot)
    await saveState(state)
    renderBedHeader()
    renderBed()
  } else if (result.action === 'clear') {
    state = clearSlot(state, bed.id, index)
    await saveState(state)
    renderBedHeader()
    renderBed()
  }
}

// ─── Init ─────────────────────────────────────────────────────────────────

async function init(): Promise<void> {
  state = await loadState()
  renderLibrary()
  setupSearch()
  renderBedHeader()
  renderBed()
}

init()

function escapeHtml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
}
