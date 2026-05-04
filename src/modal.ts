import type { SlotData } from './store'
import { PLANTS, findPlant } from './plants'

export type ModalResult =
  | { action: 'save'; slot: SlotData }
  | { action: 'clear' }
  | { action: 'cancel' }

export function openSlotModal(
  index: number,
  cols: number,
  current: SlotData,
): Promise<ModalResult> {
  return new Promise((resolve) => {
    const row = Math.floor(index / cols) + 1
    const col = (index % cols) + 1
    const colLabel = cols === 2 ? (col === 1 ? 'Left' : 'Right') : `Col ${col}`

    const overlay = document.createElement('div')
    overlay.className = 'modal-overlay'
    overlay.setAttribute('role', 'dialog')
    overlay.setAttribute('aria-modal', 'true')

    overlay.innerHTML = `
      <div class="modal">
        <div class="modal-header">
          <h2>Row ${row} &mdash; ${colLabel}</h2>
          <button class="modal-close" aria-label="Close">✕</button>
        </div>
        <div class="modal-body">
          <div class="form-field">
            <label class="form-label" for="modal-plant">Plant</label>
            <select class="form-select" id="modal-plant">
              <option value="">— Empty slot —</option>
              ${PLANTS.map(
                (p) =>
                  `<option value="${p.id}" ${current.plantTypeId === p.id ? 'selected' : ''}>
                    ${p.emoji} ${escapeHtml(p.name)}
                  </option>`,
              ).join('')}
            </select>
          </div>

          <div class="spacing-hint" id="spacing-hint" aria-live="polite">
            <span class="hint-emoji" id="hint-emoji"></span>
            <div class="hint-text">
              <span id="hint-body"></span>
              <div class="hint-desc" id="hint-desc"></div>
            </div>
          </div>

          <div class="form-field">
            <label class="form-label" for="modal-date">Planted Date</label>
            <input type="date" class="form-input" id="modal-date" value="${current.plantedDate ?? ''}" />
          </div>

          <div class="form-field">
            <label class="form-label" for="modal-notes">Notes</label>
            <textarea
              class="form-textarea"
              id="modal-notes"
              placeholder="Variety, observations, watering notes…"
            >${escapeHtml(current.notes)}</textarea>
          </div>
        </div>
        <div class="modal-footer">
          <button class="btn btn-danger" id="modal-clear">Clear Slot</button>
          <div class="modal-footer-right">
            <button class="btn btn-ghost" id="modal-cancel">Cancel</button>
            <button class="btn btn-primary" id="modal-save">Save</button>
          </div>
        </div>
      </div>
    `

    document.body.appendChild(overlay)

    const plantSelect = overlay.querySelector<HTMLSelectElement>('#modal-plant')!
    const hintEl = overlay.querySelector<HTMLElement>('#spacing-hint')!
    const hintEmoji = overlay.querySelector<HTMLElement>('#hint-emoji')!
    const hintBody = overlay.querySelector<HTMLElement>('#hint-body')!
    const hintDesc = overlay.querySelector<HTMLElement>('#hint-desc')!
    const dateInput = overlay.querySelector<HTMLInputElement>('#modal-date')!
    const notesInput = overlay.querySelector<HTMLTextAreaElement>('#modal-notes')!

    function updateHint(): void {
      const plant = findPlant(plantSelect.value)
      if (plant) {
        hintEmoji.textContent = plant.emoji
        hintBody.innerHTML = `<strong>${escapeHtml(plant.name)}</strong> needs ~${plant.spacingInches}" spacing — about <strong>${plant.recommendedCells} cell${plant.recommendedCells !== 1 ? 's' : ''}</strong> in this bed`
        hintDesc.textContent = plant.description
        hintEl.classList.add('visible')
      } else {
        hintEl.classList.remove('visible')
      }
    }

    updateHint()
    plantSelect.addEventListener('change', updateHint)

    function close(result: ModalResult): void {
      overlay.remove()
      resolve(result)
    }

    overlay.querySelector('.modal-close')!.addEventListener('click', () => close({ action: 'cancel' }))
    overlay.querySelector('#modal-cancel')!.addEventListener('click', () => close({ action: 'cancel' }))
    overlay.querySelector('#modal-clear')!.addEventListener('click', () => close({ action: 'clear' }))
    overlay.querySelector('#modal-save')!.addEventListener('click', () => {
      close({
        action: 'save',
        slot: {
          plantTypeId: plantSelect.value || null,
          plantedDate: dateInput.value || null,
          notes: notesInput.value.trim(),
        },
      })
    })

    overlay.addEventListener('click', (e) => {
      if (e.target === overlay) close({ action: 'cancel' })
    })

    function onKey(e: KeyboardEvent): void {
      if (e.key === 'Escape') {
        document.removeEventListener('keydown', onKey)
        close({ action: 'cancel' })
      }
    }
    document.addEventListener('keydown', onKey)

    requestAnimationFrame(() => plantSelect.focus())
  })
}

function escapeHtml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
}
