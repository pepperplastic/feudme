import { T } from '../lib/brand'

export default function RulingCard({ ruling }) {
  if (!ruling) return null
  const fallacies = ruling.fallacies || []
  const unsupported = ruling.unsupported_claims || []
  const strengths = ruling.strengths || []

  return (
    <div style={{
      background: T.ink,
      color: T.bone,
      padding: '22px 26px',
      position: 'relative',
      margin: '10px 0 10px 24px',
      borderRadius: 0,
    }}>
      <div style={{
        position: 'absolute',
        top: -10,
        left: 24,
        background: T.bone,
        color: T.ink,
        padding: '2px 12px',
        fontFamily: T.mono,
        fontSize: 10,
        letterSpacing: '.3em',
        textTransform: 'uppercase',
        border: `1px solid ${T.ink}`,
      }}>
        Ruling from the bench
      </div>

      {fallacies.length > 0 && (
        <section style={{ marginBottom: 18 }}>
          <div style={{ fontFamily: T.mono, fontSize: 10, letterSpacing: '.25em', textTransform: 'uppercase', color: T.blood, marginBottom: 8 }}>
            ▲ Fallacies flagged ({fallacies.length})
          </div>
          {fallacies.map((f, i) => (
            <div key={i} style={{ borderLeft: `2px solid ${T.blood}`, paddingLeft: 12, marginBottom: 10 }}>
              <div style={{ fontFamily: T.serif, fontSize: 17, fontWeight: 600, fontStyle: 'italic' }}>{f.name}</div>
              {f.quote && (
                <div style={{ fontFamily: T.mono, fontSize: 12, opacity: .7, margin: '4px 0', lineHeight: 1.4 }}>
                  "{f.quote}"
                </div>
              )}
              <div style={{ fontFamily: T.serif, fontSize: 15, lineHeight: 1.5, opacity: .9 }}>{f.explanation}</div>
            </div>
          ))}
        </section>
      )}

      {unsupported.length > 0 && (
        <section style={{ marginBottom: 18 }}>
          <div style={{ fontFamily: T.mono, fontSize: 10, letterSpacing: '.25em', textTransform: 'uppercase', color: T.bronze, marginBottom: 8 }}>
            ? Unsupported claims ({unsupported.length})
          </div>
          {unsupported.map((u, i) => (
            <div key={i} style={{ borderLeft: `2px solid ${T.bronze}`, paddingLeft: 12, marginBottom: 10 }}>
              <div style={{ fontFamily: T.serif, fontSize: 16, fontWeight: 600 }}>{u.claim}</div>
              <div style={{ fontFamily: T.serif, fontSize: 14, lineHeight: 1.5, opacity: .85 }}>{u.why}</div>
            </div>
          ))}
        </section>
      )}

      {strengths.length > 0 && (
        <section style={{ marginBottom: 18 }}>
          <div style={{ fontFamily: T.mono, fontSize: 10, letterSpacing: '.25em', textTransform: 'uppercase', color: '#8AB26A', marginBottom: 8 }}>
            ✓ Strengths
          </div>
          <ul style={{ margin: 0, paddingLeft: 18, fontFamily: T.serif, fontSize: 15, lineHeight: 1.55 }}>
            {strengths.map((s, i) => <li key={i} style={{ marginBottom: 4 }}>{s}</li>)}
          </ul>
        </section>
      )}

      {ruling.prompt_to_opponent && (
        <section style={{ borderTop: `1px solid ${T.bone}33`, paddingTop: 14 }}>
          <div style={{ fontFamily: T.mono, fontSize: 10, letterSpacing: '.25em', textTransform: 'uppercase', opacity: .6, marginBottom: 6 }}>
            To the other side
          </div>
          <div style={{ fontFamily: T.serif, fontSize: 17, fontStyle: 'italic', lineHeight: 1.5 }}>
            "{ruling.prompt_to_opponent}"
          </div>
        </section>
      )}

      <div style={{ marginTop: 18, fontFamily: T.mono, fontSize: 9, letterSpacing: '.35em', textTransform: 'uppercase', opacity: .45, textAlign: 'right' }}>
        The bench does not declare winners
      </div>
    </div>
  )
}
