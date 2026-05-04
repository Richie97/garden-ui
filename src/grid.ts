import type { Bed } from './store'
import { findPlant } from './plants'

export function renderGrid(
  container: HTMLElement,
  bed: Bed,
  onCellClick: (index: number) => void,
): void {
  const existing = container.querySelector('.bed-grid')

  const grid = document.createElement('div')
  grid.className = 'bed-grid'
  grid.style.gridTemplateColumns = `repeat(${bed.cols}, 1fr)`
  grid.style.gridTemplateRows = `repeat(${bed.rows}, 1fr)`
  grid.style.aspectRatio = `${bed.widthInches} / ${bed.heightInches}`
  grid.setAttribute('role', 'grid')
  grid.setAttribute('aria-label', `${bed.name} planting grid`)

  bed.slots.forEach((slot, index) => {
    const row = Math.floor(index / bed.cols) + 1
    const col = (index % bed.cols) + 1
    const colLabel = bed.cols === 2 ? (col === 1 ? 'Left' : 'Right') : `Col ${col}`

    const cell = document.createElement('button')
    cell.className = 'bed-cell'
    cell.dataset.index = String(index)

    const plant = slot.plantTypeId ? findPlant(slot.plantTypeId) : null

    if (plant) {
      cell.classList.add('occupied')
      cell.style.setProperty('--plant-color', plant.color)
      cell.setAttribute('aria-label', `Row ${row}, ${colLabel}: ${plant.name}`)

      const dateStr = slot.plantedDate ? formatDate(slot.plantedDate) : ''
      cell.innerHTML = `
        <span class="cell-emoji" aria-hidden="true">${plant.emoji}</span>
        <span class="cell-name">${escapeHtml(plant.name)}</span>
        ${dateStr ? `<span class="cell-date">${dateStr}</span>` : ''}
        ${slot.notes ? '<span class="cell-notes-badge" aria-hidden="true" title="Has notes">📝</span>' : ''}
      `
    } else {
      cell.classList.add('empty')
      cell.setAttribute('aria-label', `Row ${row}, ${colLabel}: empty`)
      cell.innerHTML = `<span class="cell-empty-icon" aria-hidden="true">＋</span>`
    }

    cell.addEventListener('click', () => onCellClick(index))
    grid.appendChild(cell)
  })

  if (existing) {
    container.replaceChild(grid, existing)
  } else {
    container.appendChild(grid)
  }
}

function formatDate(iso: string): string {
  const d = new Date(iso + 'T00:00:00')
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
}

function escapeHtml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
}
