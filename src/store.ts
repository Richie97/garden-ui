export interface SlotData {
  plantTypeId: string | null
  plantedDate: string | null // ISO date string
  notes: string
}

export interface Bed {
  id: string
  name: string
  cols: number
  rows: number
  widthInches: number
  heightInches: number
  slots: SlotData[]
}

export interface AppState {
  beds: Bed[]
  activeBedId: string
}

const LOCAL_KEY = 'garden-ui-v2'
const LEGACY_KEY = 'garden-ui-v1'

// Set to true once the API responds successfully; all subsequent saves go there.
let _useApi = false

function emptySlot(): SlotData {
  return { plantTypeId: null, plantedDate: null, notes: '' }
}

export function makeBed(
  id: string,
  name: string,
  cols = 2,
  rows = 5,
  widthInches = 20,
  heightInches = 45,
): Bed {
  return {
    id,
    name,
    cols,
    rows,
    widthInches,
    heightInches,
    slots: Array.from({ length: cols * rows }, emptySlot),
  }
}

function defaultState(): AppState {
  return { beds: [makeBed('bed-1', 'Main Bed')], activeBedId: 'bed-1' }
}

function loadFromLocalStorage(): AppState {
  try {
    const raw = localStorage.getItem(LOCAL_KEY)
    if (raw) {
      const parsed = JSON.parse(raw) as AppState
      if (Array.isArray(parsed.beds) && parsed.beds.length > 0) return parsed
    }
    // migrate v1 single-bed format
    const legacy = localStorage.getItem(LEGACY_KEY)
    if (legacy) {
      const old = JSON.parse(legacy) as { slots: SlotData[] }
      if (Array.isArray(old.slots)) {
        const bed = makeBed('bed-1', 'Main Bed')
        old.slots.forEach((s, i) => {
          if (i < bed.slots.length) bed.slots[i] = s
        })
        return { beds: [bed], activeBedId: 'bed-1' }
      }
    }
  } catch {
    // corrupt storage
  }
  return defaultState()
}

function saveToLocalStorage(state: AppState): void {
  localStorage.setItem(LOCAL_KEY, JSON.stringify(state))
}

// Try the API (2 s timeout). On success, all future saves go to the API.
// On failure, fall back to localStorage — so `npm run dev` works without a backend.
export async function loadState(): Promise<AppState> {
  try {
    const res = await fetch('/api/state', { signal: AbortSignal.timeout(2000) })
    if (res.ok) {
      _useApi = true
      const data = (await res.json()) as AppState | null
      if (data && Array.isArray(data.beds) && data.beds.length > 0) return data
      return defaultState()
    }
  } catch {
    // no backend — use localStorage
  }
  _useApi = false
  return loadFromLocalStorage()
}

export async function saveState(state: AppState): Promise<void> {
  if (_useApi) {
    try {
      await fetch('/api/state', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(state),
      })
      return
    } catch {
      // API disappeared mid-session — fall through to localStorage
    }
  }
  saveToLocalStorage(state)
}

export function getActiveBed(state: AppState): Bed {
  return state.beds.find((b) => b.id === state.activeBedId) ?? state.beds[0]
}

export function setActiveBed(state: AppState, bedId: string): AppState {
  return { ...state, activeBedId: bedId }
}

export function addBed(
  state: AppState,
  name: string,
  cols: number,
  rows: number,
  widthInches: number,
  heightInches: number,
): AppState {
  const id = `bed-${Date.now()}`
  return {
    beds: [...state.beds, makeBed(id, name, cols, rows, widthInches, heightInches)],
    activeBedId: id,
  }
}

export function updateBedConfig(
  state: AppState,
  bedId: string,
  updates: Partial<Pick<Bed, 'name' | 'cols' | 'rows' | 'widthInches' | 'heightInches'>>,
): AppState {
  return {
    ...state,
    beds: state.beds.map((b) => {
      if (b.id !== bedId) return b
      const cols = updates.cols ?? b.cols
      const rows = updates.rows ?? b.rows
      const total = cols * rows
      const slots =
        b.slots.length < total
          ? [...b.slots, ...Array.from({ length: total - b.slots.length }, emptySlot)]
          : b.slots.slice(0, total)
      return { ...b, ...updates, cols, rows, slots }
    }),
  }
}

export function deleteBed(state: AppState, bedId: string): AppState {
  if (state.beds.length <= 1) return state
  const beds = state.beds.filter((b) => b.id !== bedId)
  const activeBedId = state.activeBedId === bedId ? beds[0].id : state.activeBedId
  return { beds, activeBedId }
}

export function updateSlot(
  state: AppState,
  bedId: string,
  index: number,
  slot: SlotData,
): AppState {
  return {
    ...state,
    beds: state.beds.map((b) =>
      b.id === bedId
        ? { ...b, slots: b.slots.map((s, i) => (i === index ? slot : s)) }
        : b,
    ),
  }
}

export function clearSlot(state: AppState, bedId: string, index: number): AppState {
  return updateSlot(state, bedId, index, emptySlot())
}
