import type { Bed } from './store'

export type BedModalResult =
  | {
      action: 'save'
      name: string
      cols: number
      rows: number
      widthInches: number
      heightInches: number
    }
  | { action: 'cancel' }

export function openBedModal(existing?: Bed): Promise<BedModalResult> {
  return new Promise((resolve) => {
    const isEdit = !!existing
    const title = isEdit ? 'Edit Bed' : 'New Bed'

    const overlay = document.createElement('div')
    overlay.className = 'modal-overlay'
    overlay.setAttribute('role', 'dialog')
    overlay.setAttribute('aria-modal', 'true')

    overlay.innerHTML = `
      <div class="modal">
        <div class="modal-header">
          <h2>${title}</h2>
          <button class="modal-close" aria-label="Close">✕</button>
        </div>
        <div class="modal-body">
          <div class="form-field">
            <label class="form-label" for="bed-name">Name</label>
            <input
              type="text"
              class="form-input"
              id="bed-name"
              value="${escapeHtml(existing?.name ?? '')}"
              placeholder="e.g. Front Raised Bed"
              maxlength="40"
            />
          </div>

          <div class="form-row">
            <div class="form-field">
              <label class="form-label" for="bed-width">Width (inches)</label>
              <input type="number" class="form-input" id="bed-width" min="6" max="240"
                value="${existing?.widthInches ?? 20}" />
            </div>
            <div class="form-field">
              <label class="form-label" for="bed-height">Length (inches)</label>
              <input type="number" class="form-input" id="bed-height" min="6" max="480"
                value="${existing?.heightInches ?? 45}" />
            </div>
          </div>

          <div class="form-row">
            <div class="form-field">
              <label class="form-label" for="bed-cols">Columns</label>
              <select class="form-select" id="bed-cols">
                ${[1, 2, 3, 4, 5, 6]
                  .map(
                    (n) =>
                      `<option value="${n}" ${(existing?.cols ?? 2) === n ? 'selected' : ''}>${n}</option>`,
                  )
                  .join('')}
              </select>
            </div>
            <div class="form-field">
              <label class="form-label" for="bed-rows">Rows</label>
              <select class="form-select" id="bed-rows">
                ${Array.from({ length: 12 }, (_, i) => i + 1)
                  .map(
                    (n) =>
                      `<option value="${n}" ${(existing?.rows ?? 5) === n ? 'selected' : ''}>${n}</option>`,
                  )
                  .join('')}
              </select>
            </div>
          </div>

          <p class="bed-cell-count" id="bed-cell-count"></p>
        </div>
        <div class="modal-footer">
          <div></div>
          <div class="modal-footer-right">
            <button class="btn btn-ghost" id="bed-cancel">Cancel</button>
            <button class="btn btn-primary" id="bed-save">${isEdit ? 'Save Changes' : 'Create Bed'}</button>
          </div>
        </div>
      </div>
    `

    document.body.appendChild(overlay)

    const nameInput = overlay.querySelector<HTMLInputElement>('#bed-name')!
    const widthInput = overlay.querySelector<HTMLInputElement>('#bed-width')!
    const heightInput = overlay.querySelector<HTMLInputElement>('#bed-height')!
    const colsSelect = overlay.querySelector<HTMLSelectElement>('#bed-cols')!
    const rowsSelect = overlay.querySelector<HTMLSelectElement>('#bed-rows')!
    const cellCountEl = overlay.querySelector<HTMLElement>('#bed-cell-count')!

    function updateCellCount(): void {
      const cells = Number(colsSelect.value) * Number(rowsSelect.value)
      cellCountEl.textContent = `${cells} planting cells total`
    }

    updateCellCount()
    colsSelect.addEventListener('change', updateCellCount)
    rowsSelect.addEventListener('change', updateCellCount)

    function close(result: BedModalResult): void {
      overlay.remove()
      resolve(result)
    }

    overlay.querySelector('.modal-close')!.addEventListener('click', () => close({ action: 'cancel' }))
    overlay.querySelector('#bed-cancel')!.addEventListener('click', () => close({ action: 'cancel' }))
    overlay.querySelector('#bed-save')!.addEventListener('click', () => {
      const name = nameInput.value.trim()
      if (!name) {
        nameInput.focus()
        nameInput.classList.add('input-error')
        return
      }
      close({
        action: 'save',
        name,
        cols: Number(colsSelect.value),
        rows: Number(rowsSelect.value),
        widthInches: Math.max(6, Number(widthInput.value) || 20),
        heightInches: Math.max(6, Number(heightInput.value) || 45),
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

    requestAnimationFrame(() => nameInput.focus())
  })
}

function escapeHtml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
}
