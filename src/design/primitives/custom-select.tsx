// src/design/primitives/custom-select.tsx
// Accessible ARIA combobox + listbox replacing native <select> elements across the guide.
// Matches docs/third-build/controls/ geometry, keyboard model (Arrow/Home/End/Enter/Space/Escape/Tab + 700ms typeahead),
// outside-tap cancel, and bottom-edge flip. No inline style attributes.
import {
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
  type KeyboardEvent,
  type ReactElement,
  type ReactNode,
} from 'react'
import { GuideIcon } from '../layout/guide-icons'
import styles from './custom-select.module.css'

export type SelectOption = {
  value: string
  label: string
}

/** Finds the first option whose label begins with the typed prefix (case-insensitive). */
export function matchTypeahead(options: readonly SelectOption[], prefix: string): number {
  const needle = prefix.trim().toLowerCase()
  if (needle === '') return -1
  return options.findIndex((option) => option.label.toLowerCase().startsWith(needle))
}

export function CustomSelect(props: {
  id: string
  label?: string
  labelledBy?: string
  options: readonly SelectOption[]
  value: string
  onChange: (value: string) => void
  describedBy?: string
  invalid?: boolean
  errorNode?: ReactNode
  onTriggerNode?: (node: HTMLButtonElement | null) => void
  className?: string
  disabled?: boolean
}): ReactElement {
  const {
    id,
    label,
    labelledBy,
    options,
    value,
    onChange,
    describedBy,
    invalid,
    errorNode,
    onTriggerNode,
    className,
    disabled = false,
  } = props
  const autoLabelId = useId()
  const listId = `${id}-listbox`
  const labelId = labelledBy ?? (label !== undefined ? autoLabelId : undefined)
  const selectedIndex = Math.max(
    0,
    options.findIndex((option) => option.value === value),
  )

  const [open, setOpen] = useState(false)
  const [active, setActive] = useState(selectedIndex)
  const [above, setAbove] = useState(false)

  const wrapRef = useRef<HTMLDivElement>(null)
  const buttonRef = useRef<HTMLButtonElement>(null)
  const listRef = useRef<HTMLDivElement>(null)
  const typedRef = useRef({ text: '', at: 0 })

  const assignTrigger = useCallback(
    (node: HTMLButtonElement | null): void => {
      buttonRef.current = node
      onTriggerNode?.(node)
    },
    [onTriggerNode],
  )

  const checkPosition = useCallback((): void => {
    const trigger = buttonRef.current
    if (trigger === null) return
    const rect = trigger.getBoundingClientRect()
    const viewHeight = document.documentElement.clientHeight
    const belowSpace = viewHeight - rect.bottom
    setAbove(belowSpace < 260 && rect.top > belowSpace)
  }, [])

  const collapse = useCallback(
    (commit: boolean, returnFocus: boolean): void => {
      if (commit) {
        const chosen = options[active]
        if (chosen !== undefined && chosen.value !== value) onChange(chosen.value)
      }
      setOpen(false)
      typedRef.current = { text: '', at: 0 }
      if (returnFocus) buttonRef.current?.focus()
    },
    [active, onChange, options, value],
  )

  const expand = useCallback((): void => {
    if (disabled || options.length === 0) return
    setActive(selectedIndex)
    checkPosition()
    setOpen(true)
  }, [checkPosition, disabled, options.length, selectedIndex])

  useEffect(() => {
    if (!open) return undefined
    const onPointerDown = (event: PointerEvent): void => {
      const target = event.target
      if (target instanceof Node && wrapRef.current?.contains(target) === true) return
      setOpen(false)
      typedRef.current = { text: '', at: 0 }
    }
    const onRelayout = (): void => checkPosition()
    document.addEventListener('pointerdown', onPointerDown)
    document.addEventListener('scroll', onRelayout, { passive: true, capture: true })
    if (typeof addEventListener === 'function') addEventListener('resize', onRelayout, { passive: true })
    return () => {
      document.removeEventListener('pointerdown', onPointerDown)
      document.removeEventListener('scroll', onRelayout, true)
      if (typeof removeEventListener === 'function') removeEventListener('resize', onRelayout)
    }
  }, [open, checkPosition])

  useEffect(() => {
    if (!open) return
    const item = listRef.current?.children.item(active)
    if (item instanceof HTMLElement && typeof item.scrollIntoView === 'function') {
      item.scrollIntoView({ block: 'nearest' })
    }
  }, [open, active])

  const onKeyDown = (event: KeyboardEvent<HTMLButtonElement>): void => {
    if (event.ctrlKey || event.metaKey || disabled || options.length === 0) return
    const { key } = event
    if (key === 'Tab') {
      if (open) collapse(false, false)
      return
    }
    if (key === 'Escape') {
      if (open) {
        event.preventDefault()
        event.stopPropagation()
        collapse(false, true)
      }
      return
    }
    const midTypeahead = open && typedRef.current.text !== '' && event.timeStamp - typedRef.current.at <= 700
    if (key === 'Enter' || (key === ' ' && !midTypeahead)) {
      event.preventDefault()
      if (event.repeat) return
      if (open) collapse(true, true)
      else expand()
      return
    }
    const isChar = key.length === 1 && !event.altKey
    if (!isChar && key !== 'ArrowDown' && key !== 'ArrowUp' && key !== 'Home' && key !== 'End') return
    event.preventDefault()
    if (!open) expand()
    if (isChar) {
      const fresh = event.timeStamp - typedRef.current.at > 700
      const nextText = (fresh ? '' : typedRef.current.text) + key.toLowerCase()
      typedRef.current = { text: nextText, at: event.timeStamp }
      const hit = matchTypeahead(options, nextText)
      if (hit >= 0) setActive(hit)
      return
    }
    if (key === 'Home') setActive(0)
    else if (key === 'End') setActive(options.length - 1)
    else {
      const base = open ? active : selectedIndex
      setActive(Math.min(options.length - 1, Math.max(0, base + (key === 'ArrowDown' ? 1 : -1))))
    }
  }

  const current = options[selectedIndex]
  const activeOptionId = open ? `${id}-opt-${active}` : undefined

  return (
    <div ref={wrapRef} className={className === undefined ? styles.field : `${styles.field} ${className}`}>
      {label === undefined ? null : (
        <span id={labelId} className={styles.label}>
          {label}
        </span>
      )}
      <button
        ref={assignTrigger}
        id={id}
        type="button"
        role="combobox"
        disabled={disabled}
        className={styles.box}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={listId}
        aria-labelledby={labelId}
        aria-describedby={describedBy}
        aria-invalid={invalid === true ? true : undefined}
        aria-activedescendant={activeOptionId}
        onClick={() => (open ? collapse(false, true) : expand())}
        onKeyDown={onKeyDown}
      >
        <span className={styles.valueText}>{current?.label ?? ''}</span>
        <GuideIcon name="caret" size={20} className={open ? `${styles.caret} ${styles.caretOpen}` : styles.caret} />
      </button>
      <div
        ref={listRef}
        id={listId}
        role="listbox"
        aria-labelledby={labelId}
        hidden={!open}
        className={above ? `${styles.listbox} ${styles.above}` : styles.listbox}
      >
        {options.map((option, index) => {
          const isSelected = index === selectedIndex
          const isActive = index === active
          return (
            <button
              key={option.value}
              id={`${id}-opt-${index}`}
              type="button"
              role="option"
              tabIndex={-1}
              aria-selected={isSelected}
              className={isActive ? `${styles.option} ${styles.optionActive}` : styles.option}
              onPointerMove={(event) => {
                if (event.pointerType === 'mouse' && active !== index) setActive(index)
              }}
              onClick={() => {
                setActive(index)
                if (option.value !== value) onChange(option.value)
                setOpen(false)
                typedRef.current = { text: '', at: 0 }
                buttonRef.current?.focus()
              }}
            >
              <span>{option.label}</span>
              {isSelected ? <GuideIcon name="check" size={20} className={styles.check} /> : null}
            </button>
          )
        })}
      </div>
      {errorNode}
    </div>
  )
}
