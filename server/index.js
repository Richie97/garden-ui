const express = require('express')
const { readFile, writeFile, mkdir } = require('fs/promises')
const path = require('path')

const DATA_DIR = path.join(__dirname, 'data')
const DATA_FILE = path.join(DATA_DIR, 'state.json')
const DIST_DIR = path.join(__dirname, '..', 'dist')
const PORT = process.env.PORT ?? 3000

const app = express()
app.use(express.json({ limit: '1mb' }))
app.use(express.static(DIST_DIR))

app.get('/api/state', async (_req, res) => {
  try {
    const data = await readFile(DATA_FILE, 'utf8')
    res.json(JSON.parse(data))
  } catch {
    res.json(null) // no state saved yet — client will use defaults
  }
})

app.post('/api/state', async (req, res) => {
  try {
    await mkdir(DATA_DIR, { recursive: true })
    await writeFile(DATA_FILE, JSON.stringify(req.body, null, 2))
    res.json({ ok: true })
  } catch (err) {
    res.status(500).json({ error: String(err) })
  }
})

// SPA fallback — all non-asset routes serve index.html
app.get(/.*/, (_req, res) => {
  res.sendFile(path.join(DIST_DIR, 'index.html'))
})

app.listen(PORT, () => {
  console.log(`Garden UI running on http://localhost:${PORT}`)
})
