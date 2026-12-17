import { useState } from 'react'
import type { CSSProperties } from 'react'
import { Eye, EyeOff } from 'lucide-react'

// PIN入力欄＋目隠し切替ボタン
// type="password" の切替はスマホ(iOS)で効かないことがあるため、
// type="text" 固定で -webkit-text-security により伏せ字を切り替える
export function PinInput({ value, onChange, placeholder = '••••', style }: {
  value: string
  onChange: (v: string) => void
  placeholder?: string
  style?: CSSProperties
}) {
  const [show, setShow] = useState(false)
  const mask = show ? 'none' : 'disc'
  return (
    <div style={{ display:'flex', gap:8, alignItems:'center' }}>
      <input
        type="text"
        inputMode="numeric"
        pattern="[0-9]*"
        autoComplete="off"
        autoCorrect="off"
        spellCheck={false}
        maxLength={4}
        value={value}
        onChange={e => onChange(e.target.value.replace(/\D/g, '').slice(0, 4))}
        placeholder={placeholder}
        style={{ flex:1, minWidth:0, ...style, WebkitTextSecurity: mask, textSecurity: mask } as any}
      />
      <button
        type="button"
        aria-label={show ? 'PINを隠す' : 'PINを表示'}
        onPointerDown={e => e.preventDefault()}
        onClick={() => setShow(s => !s)}
        style={{ background:'var(--bg3)', border:'1px solid var(--bd2)', color:'var(--tx3)', borderRadius:'var(--r)', padding:'9px 12px', cursor:'pointer', flexShrink:0, touchAction:'manipulation', display:'flex', alignItems:'center' }}>
        {show ? <EyeOff size={16}/> : <Eye size={16}/>}
      </button>
    </div>
  )
}
