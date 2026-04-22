export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' })
  }

  const apiKey = process.env.ANTHROPIC_API_KEY
  if (!apiKey) {
    return res.status(500).json({ error: 'ANTHROPIC_API_KEY not configured on server' })
  }

  try {
    const { topic, transcript, sideAName, sideBName } = req.body || {}

    if (!topic || !Array.isArray(transcript) || transcript.length === 0) {
      return res.status(400).json({ error: 'Missing topic or transcript' })
    }

    const system = `You are the Referee in a formal debate. You are strictly neutral: you never declare a winner and never state which side you personally favor.

Your ONLY job is to analyze the most recent turn in the debate and return a structured ruling.

For that turn, identify:
1. Logical fallacies present (name them precisely: ad hominem, straw man, false dichotomy, appeal to authority, slippery slope, hasty generalization, circular reasoning, no true Scotsman, tu quoque, genetic fallacy, appeal to emotion, red herring, etc). Only flag what is actually present — do not invent.
2. Factual claims that are unsupported, misleading, or need a source. Be specific about which claim.
3. Argumentative strengths in the turn (what they did well).
4. One concise prompt that invites the OTHER side to engage with the strongest point just made.

Respond ONLY with a valid JSON object, no preamble, no markdown fences. Schema:
{
  "fallacies": [{"name": "string", "quote": "short excerpt from the turn", "explanation": "one sentence"}],
  "unsupported_claims": [{"claim": "string", "why": "one sentence"}],
  "strengths": ["one sentence"],
  "prompt_to_opponent": "one sentence"
}

If a category has nothing, return an empty array. Keep all strings tight — under 200 chars each. Never pick a winner.`

    const transcriptStr = transcript.map((t, i) => {
      const name = t.side === 'A' ? (sideAName || 'Side A') : (sideBName || 'Side B')
      return `[Turn ${i + 1} — ${name}]\n${t.body}`
    }).join('\n\n')

    const userMsg = `Debate topic: "${topic}"\n\nFull transcript so far (most recent turn is last):\n${transcriptStr}\n\nAnalyze only the most recent turn. Return the JSON ruling.`

    const anthropicRes = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': apiKey,
        'anthropic-version': '2023-06-01',
      },
      body: JSON.stringify({
        model: 'claude-sonnet-4-20250514',
        max_tokens: 1000,
        system,
        messages: [{ role: 'user', content: userMsg }],
      }),
    })

    if (!anthropicRes.ok) {
      const errText = await anthropicRes.text()
      console.error('Anthropic error:', errText)
      return res.status(502).json({ error: 'Upstream model error', detail: errText })
    }

    const data = await anthropicRes.json()
    const text = data.content
      .filter(b => b.type === 'text')
      .map(b => b.text)
      .join('')
      .replace(/```json|```/g, '')
      .trim()

    let parsed
    try {
      parsed = JSON.parse(text)
    } catch (e) {
      console.error('Parse error. Raw:', text)
      return res.status(500).json({ error: 'Referee returned invalid JSON', raw: text })
    }

    return res.status(200).json(parsed)
  } catch (err) {
    console.error(err)
    return res.status(500).json({ error: err.message || 'Unknown error' })
  }
}
