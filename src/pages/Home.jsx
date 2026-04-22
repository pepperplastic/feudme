import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { T } from '../lib/brand'
import Wordmark from '../components/Wordmark.jsx'

function generateToken() {
  return Math.random().toString(36).slice(2, 10) + Math.random().toString(36).slice(2, 6)
}

export default function Home() {
  const nav = useNavigate()
  const [motion, setMotion] = useState('')
  const [sideAName, setSideAName] = useState('')
  const [creatorSide, setCreatorSide] = useState('A')
  const [creating, setCreating] = useState(false)
  const [err, setErr] = useState(null)

  async function createDebate() {
    if (!motion.trim() || !sideAName.trim()) return
    setCreating(true)
    setErr(null)
    const token = generateToken()
    try {
      const { data, error } = await supabase
        .from('debates')
        .insert({
          motion: motion.trim(),
          side_a_name: creatorSide === 'A' ? sideAName.trim() : null,
          side_b_name: creatorSide === 'B' ? sideAName.trim() : null,
          share_token: token,
          status: 'awaiting_opponent',
        })
        .select()
        .single()
      if (error) throw error
      localStorage.setItem(`feudme_side_${data.id}`, creatorSide)
      nav(`/d/${token}`)
    } catch (e) {
      setErr(e.message || 'Could not start the debate.')
      setCreating(false)
    }
  }

  return (
    <div style={{ minHeight: '100vh', background: T.bone, color: T.ink, padding: '48px 24px' }}>
      <div style={{ maxWidth: 760, margin: '0 auto' }}>

        <div style={{ borderTop: `3px double ${T.ink}`, borderBottom: `1px solid ${T.ink}`, padding: '14px 0 10px', marginBottom: 36, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <Wordmark size={26} />
          <span style={{ fontFamily: T.mono, fontSize: 10, letterSpacing: '.3em', textTransform: 'uppercase', color: T.muted }}>Neutral ground</span>
        </div>

        <h1 style={{
          fontFamily: T.display,
          fontSize: 'clamp(72px, 12vw, 144px)',
          lineHeight: .86,
          letterSpacing: '-.02em',
          margin: '12px 0 16px',
          color: T.ink,
        }}>
          FEUD<br/>ANYONE.<br/>
          <span style={{ color: T.blood }}>ANYWHERE.</span>
        </h1>

        <p style={{ fontFamily: T.serif, fontSize: 20, lineHeight: 1.55, maxWidth: 560, color: T.ink, margin: '0 0 40px' }}>
          Pick a topic. Send a link. Take turns. After every round an impartial referee flags
          <em> logical fallacies</em>, notes <em>unsupported claims</em>, and calls out
          <em> what was actually said well</em>. No winner is declared. The point is to hash it out.
        </p>

        <div style={{ display: 'flex', alignItems: 'center', gap: 12, color: T.muted, fontFamily: T.mono, fontSize: 10, letterSpacing: '.2em', textTransform: 'uppercase', marginBottom: 24 }}>
          <span style={{ flex: 1, height: 1, background: T.ink, opacity: .25 }} />
          <span>Start a feud</span>
          <span style={{ flex: 1, height: 1, background: T.ink, opacity: .25 }} />
        </div>

        <div style={{ marginBottom: 22 }}>
          <label style={{ fontFamily: T.mono, fontSize: 10, letterSpacing: '.25em', textTransform: 'uppercase', color: T.muted, display: 'block', marginBottom: 8 }}>
            Resolved, that —
          </label>
          <textarea
            value={motion}
            onChange={(e) => setMotion(e.target.value)}
            placeholder="e.g. Remote work has been a net negative for early-career professionals."
            rows={3}
            style={{
              width: '100%',
              background: 'transparent',
              border: 'none',
              borderBottom: `2px solid ${T.ink}`,
              padding: '12px 0',
              fontFamily: T.serif,
              fontSize: 22,
              fontStyle: 'italic',
              color: T.ink,
              resize: 'none',
              outline: 'none',
            }}
          />
        </div>

        <div style={{ marginBottom: 22 }}>
          <label style={{ fontFamily: T.mono, fontSize: 10, letterSpacing: '.25em', textTransform: 'uppercase', color: T.muted, display: 'block', marginBottom: 8 }}>
            Your corner name
          </label>
          <input
            value={sideAName}
            onChange={(e) => setSideAName(e.target.value)}
            placeholder="How you'll appear in the debate"
            style={{
              width: '100%',
              background: 'transparent',
              border: 'none',
              borderBottom: `1px solid ${T.ink}`,
              padding: '10px 0',
              fontFamily: T.serif,
              fontSize: 18,
              color: T.ink,
              outline: 'none',
            }}
          />
        </div>

        <div style={{ marginBottom: 36 }}>
          <label style={{ fontFamily: T.mono, fontSize: 10, letterSpacing: '.25em', textTransform: 'uppercase', color: T.muted, display: 'block', marginBottom: 12 }}>
            You're arguing —
          </label>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
            {[
              { id: 'A', label: 'For the motion', color: T.blood, sub: 'Affirmative' },
              { id: 'B', label: 'Against it', color: T.cobalt, sub: 'Opposition' },
            ].map(opt => {
              const on = creatorSide === opt.id
              return (
                <button
                  key={opt.id}
                  onClick={() => setCreatorSide(opt.id)}
                  style={{
                    background: on ? opt.color : 'transparent',
                    color: on ? T.bone : T.ink,
                    border: `2px solid ${opt.color}`,
                    padding: '18px 14px',
                    cursor: 'pointer',
                    textAlign: 'left',
                    fontFamily: T.display,
                    transition: 'all .15s',
                  }}
                >
                  <div style={{ fontFamily: T.mono, fontSize: 10, letterSpacing: '.3em', textTransform: 'uppercase', opacity: .8, marginBottom: 6 }}>
                    {opt.sub}
                  </div>
                  <div style={{ fontSize: 28, lineHeight: 1, letterSpacing: '-.01em', textTransform: 'uppercase' }}>
                    {opt.label}
                  </div>
                </button>
              )
            })}
          </div>
        </div>

        <button
          onClick={createDebate}
          disabled={!motion.trim() || !sideAName.trim() || creating}
          style={{
            width: '100%',
            background: T.ink,
            color: T.bone,
            border: 'none',
            padding: 22,
            fontFamily: T.display,
            fontSize: 28,
            letterSpacing: '.04em',
            cursor: 'pointer',
            opacity: (!motion.trim() || !sideAName.trim() || creating) ? .4 : 1,
            textTransform: 'uppercase',
          }}
        >
          {creating ? 'Starting…' : 'Create debate →'}
        </button>

        {err && (
          <div style={{ marginTop: 16, fontFamily: T.mono, fontSize: 12, color: T.blood }}>
            {err}
          </div>
        )}

        <p style={{ fontFamily: T.mono, fontSize: 10, letterSpacing: '.25em', textTransform: 'uppercase', color: T.muted, textAlign: 'center', marginTop: 40 }}>
          You'll get a link to send your opponent
        </p>
      </div>
    </div>
  )
}
