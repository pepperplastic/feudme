import { useEffect, useRef, useState } from 'react'
import { useParams } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { callReferee } from '../lib/referee'
import { T, sideColor, sideLabel } from '../lib/brand'
import Wordmark from '../components/Wordmark.jsx'
import TurnCard from '../components/TurnCard.jsx'
import RulingCard from '../components/RulingCard.jsx'

export default function Debate() {
  const { shareToken } = useParams()
  const [debate, setDebate] = useState(null)
  const [turns, setTurns] = useState([])
  const [rulings, setRulings] = useState([])
  const [mySide, setMySide] = useState(null)
  const [draft, setDraft] = useState('')
  const [joinName, setJoinName] = useState('')
  const [loading, setLoading] = useState(false)
  const [err, setErr] = useState(null)
  const [copied, setCopied] = useState(false)
  const textareaRef = useRef(null)

  useEffect(() => {
    if (!shareToken) return
    let debateId = null

    async function load() {
      const { data: d, error } = await supabase
        .from('debates')
        .select('*')
        .eq('share_token', shareToken)
        .single()
      if (error || !d) {
        setErr('Debate not found.')
        return
      }
      setDebate(d)
      debateId = d.id

      const stored = localStorage.getItem(`feudme_side_${d.id}`)
      if (stored) setMySide(stored)

      const [{ data: ts }, { data: rs }] = await Promise.all([
        supabase.from('turns').select('*').eq('debate_id', d.id).order('created_at', { ascending: true }),
        supabase.from('rulings').select('*').eq('debate_id', d.id).order('created_at', { ascending: true }),
      ])
      setTurns(ts || [])
      setRulings(rs || [])
    }
    load()

    const channel = supabase
      .channel(`debate:${shareToken}`)
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'turns' }, (payload) => {
        if (payload.new.debate_id === debateId) {
          setTurns((prev) => prev.some((t) => t.id === payload.new.id) ? prev : [...prev, payload.new])
        }
      })
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'rulings' }, (payload) => {
        if (payload.new.debate_id === debateId) {
          setRulings((prev) => prev.some((r) => r.id === payload.new.id) ? prev : [...prev, payload.new])
        }
      })
      .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'debates' }, (payload) => {
        if (payload.new.id === debateId) setDebate(payload.new)
      })
      .subscribe()

    return () => { supabase.removeChannel(channel) }
  }, [shareToken])

  async function joinAsMissingSide() {
    if (!joinName.trim() || !debate) return
    const missing = debate.side_a_name ? 'B' : 'A'
    const update = missing === 'A' ? { side_a_name: joinName.trim() } : { side_b_name: joinName.trim() }
    const { data, error } = await supabase
      .from('debates')
      .update({ ...update, status: 'active' })
      .eq('id', debate.id)
      .select()
      .single()
    if (error) { setErr(error.message); return }
    setDebate(data)
    localStorage.setItem(`feudme_side_${debate.id}`, missing)
    setMySide(missing)
  }

  const activeSide = turns.length === 0 ? 'A' : (turns[turns.length - 1].side === 'A' ? 'B' : 'A')
  const isMyTurn = mySide === activeSide && debate?.status === 'active'

  async function submitTurn() {
    if (!draft.trim() || loading || !isMyTurn) return
    setLoading(true)
    setErr(null)
    const body = draft.trim()
    try {
      const { data: turn, error: te } = await supabase
        .from('turns')
        .insert({ debate_id: debate.id, side: mySide, body })
        .select()
        .single()
      if (te) throw te

      setDraft('')
      const nextTurns = [...turns, turn]

      const ruling = await callReferee({
        topic: debate.motion,
        transcript: nextTurns.map(t => ({ side: t.side, body: t.body })),
        sideAName: debate.side_a_name,
        sideBName: debate.side_b_name,
      })

      const { error: re } = await supabase.from('rulings').insert({
        debate_id: debate.id,
        turn_id: turn.id,
        fallacies: ruling.fallacies || [],
        unsupported_claims: ruling.unsupported_claims || [],
        strengths: ruling.strengths || [],
        prompt_to_opponent: ruling.prompt_to_opponent || null,
      })
      if (re) throw re
    } catch (e) {
      setErr(e.message || 'Something went wrong.')
      setDraft(body)
    } finally {
      setLoading(false)
      setTimeout(() => textareaRef.current?.focus(), 50)
    }
  }

  function copyShare() {
    navigator.clipboard.writeText(window.location.href)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  if (err && !debate) {
    return (
      <div style={{ minHeight: '100vh', background: T.bone, padding: 48, fontFamily: T.serif, textAlign: 'center' }}>
        <Wordmark size={24} />
        <p style={{ marginTop: 24 }}>{err}</p>
      </div>
    )
  }
  if (!debate) {
    return (
      <div style={{ minHeight: '100vh', background: T.bone, padding: 48, fontFamily: T.serif, textAlign: 'center' }}>
        <Wordmark size={24} />
        <p style={{ fontFamily: T.mono, fontSize: 11, letterSpacing: '.3em', textTransform: 'uppercase', color: T.muted, marginTop: 24 }}>
          Loading debate…
        </p>
      </div>
    )
  }

  if (!mySide) {
    const missing = debate.side_a_name ? 'B' : 'A'
    const existingName = debate.side_a_name || debate.side_b_name
    const existingSide = debate.side_a_name ? 'A' : 'B'
    return (
      <div style={{ minHeight: '100vh', background: T.bone, color: T.ink, padding: '48px 24px' }}>
        <div style={{ maxWidth: 640, margin: '0 auto' }}>
          <div style={{ borderTop: `3px double ${T.ink}`, borderBottom: `1px solid ${T.ink}`, padding: '14px 0', marginBottom: 36 }}>
            <Wordmark size={24} />
          </div>
          <div style={{ fontFamily: T.mono, fontSize: 10, letterSpacing: '.3em', textTransform: 'uppercase', color: T.muted, marginBottom: 8 }}>
            You've been challenged —
          </div>
          <h1 style={{ fontFamily: T.serif, fontSize: 32, fontStyle: 'italic', lineHeight: 1.3, margin: '0 0 28px' }}>
            "{debate.motion}"
          </h1>
          <p style={{ fontFamily: T.serif, fontSize: 18, lineHeight: 1.5, marginBottom: 32 }}>
            <strong style={{ color: sideColor(existingSide) }}>{existingName}</strong> is arguing {sideLabel(existingSide).toLowerCase()}. You'll take the {sideLabel(missing).toLowerCase()} side.
          </p>
          <label style={{ fontFamily: T.mono, fontSize: 10, letterSpacing: '.25em', textTransform: 'uppercase', color: T.muted, display: 'block', marginBottom: 8 }}>
            Your corner name
          </label>
          <input
            value={joinName}
            onChange={(e) => setJoinName(e.target.value)}
            placeholder="How you'll appear"
            style={{
              width: '100%',
              background: 'transparent',
              border: 'none',
              borderBottom: `2px solid ${T.ink}`,
              padding: '10px 0',
              fontFamily: T.serif,
              fontSize: 20,
              color: T.ink,
              outline: 'none',
              marginBottom: 28,
            }}
          />
          <button
            onClick={joinAsMissingSide}
            disabled={!joinName.trim()}
            style={{
              width: '100%',
              background: sideColor(missing),
              color: T.bone,
              border: 'none',
              padding: 20,
              fontFamily: T.display,
              fontSize: 26,
              letterSpacing: '.04em',
              cursor: 'pointer',
              opacity: !joinName.trim() ? .4 : 1,
              textTransform: 'uppercase',
            }}
          >
            Accept the feud →
          </button>
        </div>
      </div>
    )
  }

  if (debate.status === 'awaiting_opponent') {
    return (
      <div style={{ minHeight: '100vh', background: T.bone, color: T.ink, padding: '48px 24px' }}>
        <div style={{ maxWidth: 640, margin: '0 auto' }}>
          <div style={{ borderTop: `3px double ${T.ink}`, borderBottom: `1px solid ${T.ink}`, padding: '14px 0', marginBottom: 36 }}>
            <Wordmark size={24} />
          </div>
          <div style={{ fontFamily: T.mono, fontSize: 10, letterSpacing: '.3em', textTransform: 'uppercase', color: T.muted, marginBottom: 8 }}>
            Motion on the floor —
          </div>
          <h1 style={{ fontFamily: T.serif, fontSize: 28, fontStyle: 'italic', lineHeight: 1.3, margin: '0 0 32px' }}>
            "{debate.motion}"
          </h1>
          <div style={{ background: T.ink, color: T.bone, padding: 28, textAlign: 'center', marginBottom: 24 }}>
            <div style={{ fontFamily: T.mono, fontSize: 10, letterSpacing: '.3em', textTransform: 'uppercase', color: T.bronze, marginBottom: 12 }}>
              Send this link to your opponent
            </div>
            <div style={{ fontFamily: T.mono, fontSize: 14, wordBreak: 'break-all', marginBottom: 16, opacity: .9 }}>
              {window.location.href}
            </div>
            <button
              onClick={copyShare}
              style={{
                background: T.bronze,
                color: T.ink,
                border: 'none',
                padding: '12px 24px',
                fontFamily: T.display,
                fontSize: 18,
                letterSpacing: '.04em',
                cursor: 'pointer',
                textTransform: 'uppercase',
              }}
            >
              {copied ? 'Copied ✓' : 'Copy link'}
            </button>
          </div>
          <p style={{ fontFamily: T.mono, fontSize: 10, letterSpacing: '.25em', textTransform: 'uppercase', color: T.muted, textAlign: 'center' }}>
            This page will update automatically when they accept
          </p>
        </div>
      </div>
    )
  }

  const sideName = (s) => s === 'A' ? debate.side_a_name : debate.side_b_name
  const turnsAndRulings = []
  turns.forEach((t, i) => {
    turnsAndRulings.push({ kind: 'turn', data: t, index: i })
    const r = rulings.find(r => r.turn_id === t.id)
    if (r) turnsAndRulings.push({ kind: 'ruling', data: r })
  })

  return (
    <div style={{ minHeight: '100vh', background: T.bone, color: T.ink, padding: '24px 20px 60px' }}>
      <div style={{ maxWidth: 960, margin: '0 auto' }}>

        <div style={{ borderTop: `3px double ${T.ink}`, borderBottom: `1px solid ${T.ink}`, padding: '12px 0', marginBottom: 24, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <Wordmark size={22} />
          <span style={{ fontFamily: T.mono, fontSize: 10, letterSpacing: '.3em', textTransform: 'uppercase', color: T.muted }}>
            Turn {turns.length} · In progress
          </span>
        </div>

        <div style={{ textAlign: 'center', marginBottom: 32 }}>
          <div style={{ fontFamily: T.mono, fontSize: 10, letterSpacing: '.3em', textTransform: 'uppercase', color: T.muted, marginBottom: 8 }}>
            The motion
          </div>
          <div style={{ fontFamily: T.serif, fontStyle: 'italic', fontSize: 'clamp(22px, 3.5vw, 30px)', lineHeight: 1.3, maxWidth: 720, margin: '0 auto' }}>
            "{debate.motion}"
          </div>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr auto 1fr', alignItems: 'center', gap: 16, marginBottom: 32 }}>
          {['A', 'B'].map((s, i) => (
            <div key={s} style={{ order: i === 0 ? 0 : 2 }}>
              <div style={{
                textAlign: s === 'A' ? 'left' : 'right',
                borderTop: `3px solid ${sideColor(s)}`,
                paddingTop: 10,
                opacity: activeSide === s && !loading ? 1 : .4,
                transition: 'opacity .3s',
              }}>
                <div style={{ fontFamily: T.mono, fontSize: 10, letterSpacing: '.25em', textTransform: 'uppercase', color: sideColor(s) }}>
                  {sideLabel(s)} {activeSide === s && !loading && <span>● on record</span>}
                </div>
                <div style={{ fontFamily: T.display, fontSize: 32, textTransform: 'uppercase', marginTop: 2, letterSpacing: '-.01em' }}>
                  {sideName(s)} {mySide === s && <span style={{ fontFamily: T.mono, fontSize: 10, color: T.muted }}>(you)</span>}
                </div>
              </div>
            </div>
          ))}
          <div style={{ order: 1, fontFamily: T.display, fontSize: 24, color: T.muted }}>VS</div>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 16, marginBottom: 24 }}>
          {turnsAndRulings.map((item, i) => {
            if (item.kind === 'turn') {
              return <TurnCard key={`t-${item.data.id}`} turn={{ side: item.data.side, body: item.data.body }} index={item.index} sideName={sideName(item.data.side)} />
            }
            return <RulingCard key={`r-${item.data.id}`} ruling={item.data} />
          })}

          {loading && (
            <div style={{ textAlign: 'center', padding: 24, fontFamily: T.mono, fontSize: 11, letterSpacing: '.3em', textTransform: 'uppercase', color: T.bronze }}>
              The referee is deliberating…
            </div>
          )}
        </div>

        {!isMyTurn ? (
          <div style={{ background: T.boneDeep, padding: 20, textAlign: 'center' }}>
            <div style={{ fontFamily: T.mono, fontSize: 10, letterSpacing: '.3em', textTransform: 'uppercase', color: T.muted }}>
              Waiting on {sideName(activeSide)} to respond
            </div>
          </div>
        ) : (
          <div style={{
            background: T.boneDeep,
            border: `2px solid ${sideColor(mySide)}`,
            padding: 18,
          }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: 10 }}>
              <div style={{ fontFamily: T.mono, fontSize: 10, letterSpacing: '.25em', textTransform: 'uppercase', color: sideColor(mySide) }}>
                Your turn · {sideLabel(mySide).toLowerCase()}
              </div>
              <div style={{ fontFamily: T.mono, fontSize: 10, color: T.muted }}>
                ⌘/Ctrl + Enter to submit
              </div>
            </div>
            <textarea
              ref={textareaRef}
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              onKeyDown={(e) => {
                if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') submitTurn()
              }}
              placeholder={turns.length === 0 ? 'Open with your strongest case…' : 'Respond to what was just said…'}
              rows={4}
              disabled={loading}
              style={{
                width: '100%',
                background: 'transparent',
                border: 'none',
                fontFamily: T.serif,
                fontSize: 18,
                lineHeight: 1.5,
                color: T.ink,
                resize: 'vertical',
                outline: 'none',
              }}
            />
            <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: 8 }}>
              <button
                onClick={submitTurn}
                disabled={!draft.trim() || loading}
                style={{
                  background: sideColor(mySide),
                  color: T.bone,
                  border: 'none',
                  padding: '12px 28px',
                  fontFamily: T.display,
                  fontSize: 18,
                  letterSpacing: '.04em',
                  cursor: 'pointer',
                  textTransform: 'uppercase',
                  opacity: (!draft.trim() || loading) ? .4 : 1,
                }}
              >
                Submit turn →
              </button>
            </div>
            {err && (
              <div style={{ marginTop: 12, fontFamily: T.mono, fontSize: 11, color: T.blood }}>
                {err}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  )
}
