import { T } from '../lib/brand'

export default function Wordmark({ size = 32, inline = true }) {
  return (
    <span
      style={{
        fontFamily: T.display,
        fontSize: size,
        lineHeight: .88,
        letterSpacing: '-.02em',
        display: inline ? 'inline-flex' : 'flex',
        alignItems: 'baseline',
        userSelect: 'none',
      }}
    >
      <span style={{ color: T.ink }}>FEUD</span>
      <span style={{ color: T.blood }}>ME</span>
    </span>
  )
}
