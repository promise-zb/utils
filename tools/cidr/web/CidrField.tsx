import { useEffect, useRef, useState } from 'react'
import {
  cidrFromParts,
  emptyParts,
  netMessage,
  netSideOf,
  numberChoices,
  octetText,
  partKey,
  partsFromCidr,
  prefixText,
  type CidrParts,
} from '../src/index'

interface CidrFieldProps {
  label: string
  action: string
  history: string[]
  keep?: boolean
  onCommit: (cidr: string) => void
}

const labels = ['第一段', '第二段', '第三段', '第四段', '前缀']
const octetOptions = numberChoices(255)
const prefixOptions = numberChoices(32)

export default function CidrField({
  label,
  action,
  history,
  keep = false,
  onCommit,
}: CidrFieldProps) {
  const [parts, setParts] = useState<CidrParts>(emptyParts)
  const [menu, setMenu] = useState<number | null>(null)
  const [hint, setHint] = useState('')
  const rootRef = useRef<HTMLDivElement>(null)
  const inputs = useRef<Array<HTMLInputElement | null>>([])
  const cidr = cidrFromParts(parts)
  const side = cidr ? netSideOf(cidr) : null
  const ready = cidr !== null

  useEffect(() => {
    if (menu === null) return
    function close(event: MouseEvent) {
      if (!rootRef.current?.contains(event.target as Node)) setMenu(null)
    }
    document.addEventListener('mousedown', close)
    return () => document.removeEventListener('mousedown', close)
  }, [menu])

  function commit() {
    const cidr = cidrFromParts(parts)
    if (!cidr) {
      setHint('四段填 0 到 255，前缀填 0 到 32')
      return
    }
    setHint('')
    onCommit(cidr)
    setParts(keep ? (partsFromCidr(cidr) ?? emptyParts) : emptyParts)
  }

  function pickCidr(value: string) {
    const next = partsFromCidr(value)
    if (!next) return
    setHint('')
    setParts(next)
    setMenu(null)
  }

  function choose(index: number, value: string) {
    const key = partKey(index)
    setParts((current) => ({ ...current, [key]: value }))
    setHint('')
    setMenu(null)
    if (index < 4) inputs.current[index + 1]?.focus()
  }

  function edit(index: number, raw: string) {
    const key = partKey(index)
    const dotted = raw.includes('.')
    const digits = raw.replace(/\D/g, '')
    const text = index < 4 ? octetText(raw) : prefixText(raw)
    setParts((current) => ({ ...current, [key]: text }))
    setHint('')
    const limit = index < 4 ? 3 : 2
    if (index < 4 && (dotted || digits.length >= limit)) inputs.current[index + 1]?.focus()
  }

  function field(index: number, options: string[]) {
    const key = partKey(index)
    return (
      <span className="cidr-combo" key={labels[index]}>
        <input
          ref={(node) => {
            inputs.current[index] = node
          }}
          aria-label={labels[index]}
          inputMode="numeric"
          value={parts[key]}
          onChange={(event) => edit(index, event.target.value)}
          onKeyDown={(event) => {
            if (event.key === 'Enter') commit()
            if (event.key === 'Backspace' && parts[key] === '' && index > 0) {
              inputs.current[index - 1]?.focus()
            }
          }}
        />
        <button
          type="button"
          className="cidr-caret"
          aria-label={`选择${labels[index]}`}
          aria-expanded={menu === index}
          onMouseDown={(event) => event.preventDefault()}
          onClick={() => setMenu((current) => (current === index ? null : index))}
        >
          ▾
        </button>
        {menu === index ? (
          <ul className="cidr-drop">
            {options.map((item) => (
              <li key={item}>
                <button
                  type="button"
                  className={item === parts[key] ? 'current' : undefined}
                  onMouseDown={(event) => {
                    event.preventDefault()
                    choose(index, item)
                  }}
                >
                  {item}
                </button>
              </li>
            ))}
          </ul>
        ) : null}
      </span>
    )
  }

  return (
    <div className="cidr-entry" ref={rootRef}>
      <span className="cidr-label">{label}</span>
      <div className="cidr-boxes">
        {[0, 1, 2, 3].map((index) => (
          <span className="cidr-piece" key={labels[index]}>
            {index > 0 ? <span className="cidr-sep">.</span> : null}
            {field(index, octetOptions)}
          </span>
        ))}
        <span className="cidr-sep">/</span>
        {field(4, prefixOptions)}
      </div>
      <button type="button" className="cidr-confirm" disabled={!ready} onClick={commit}>
        {action}
      </button>
      {side ? <strong className={`cidr-net ${side}`}>{netMessage[side]}</strong> : null}
      <select
        className="cidr-history"
        aria-label="选择已测网段"
        value=""
        onChange={(event) => {
          if (event.target.value) pickCidr(event.target.value)
        }}
      >
        <option value="">选择已测网段</option>
        {history.map((item) => (
          <option key={item} value={item}>
            {item}
          </option>
        ))}
      </select>
      {hint ? <p className="cidr-hint">{hint}</p> : null}
    </div>
  )
}
