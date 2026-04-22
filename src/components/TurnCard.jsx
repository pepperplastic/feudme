import { T, sideColor } from '../lib/brand'

export default function TurnCard({ turn, index, sideName }) {
  const c = sideColor(turn.side)
  return (
    <div style={{
      background: 'rgba(255,255,255,.5)',
      borderLeft: `4px solid ${c}`,
      padding: '18px 22px',
      boxShadow: `0 1px 0 ${T.ink}22`,
    }}>
      <div style={{ fontFamily: T.mono, fontSize: 10, letterSpacing: '.25em', textTransform: 'uppercase', color: c, marginBottom: 8 }}>
        Turn {index + 1} · {sideName}
      </div>
      <div style={{ fontFamily: T.serif, fontSize: 18, lineHeight: 1.55, whiteSpace: 'pre-wrap' }}>
        {turn.body}
      </div>
    </div>
  )
}
