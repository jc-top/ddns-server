const $ = (id) => document.getElementById(id)

async function refresh() {
  try {
    const [health, info] = await Promise.all([
      fetch('/api/health').then((res) => res.json()),
      fetch('/api/info').then((res) => res.json())
    ])

    const statusEl = $('health-status')
    statusEl.textContent = health.status
    statusEl.classList.toggle('ok', health.status === 'ok')
    $('health-uptime').textContent = `${health.uptime}s`
    $('app-version').textContent = info.version
    $('app-runtime').textContent = info.runtime
  } catch (err) {
    $('health-status').textContent = 'unreachable'
    console.error(err)
  }
}

document.addEventListener('DOMContentLoaded', () => {
  refresh()

  $('refresh-btn').addEventListener('click', refresh)

  $('echo-form').addEventListener('submit', async (event) => {
    event.preventDefault()

    const message = $('echo-input').value.trim()
    if (!message) return

    try {
      const res = await fetch('/api/echo', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message })
      })
      const data = await res.json()
      $('echo-result').textContent = JSON.stringify(data, null, 2)
    } catch (err) {
      $('echo-result').textContent = `Request failed: ${err}`
    }
  })
})
