export async function callReferee({ topic, transcript, sideAName, sideBName }) {
  const res = await fetch('/api/referee', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ topic, transcript, sideAName, sideBName }),
  })
  if (!res.ok) {
    const err = await res.text()
    throw new Error(`Referee unavailable (${res.status}): ${err}`)
  }
  return res.json()
}
