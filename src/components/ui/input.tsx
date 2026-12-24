import * as React from "react"
import { Input as InputPrimitive } from "@base-ui/react/input"
import { CloseIcon, SearchIcon } from "@/components/fixly-icon"
import { Button } from "@/components/ui/button"
import { Spinner } from "@/components/ui/spinner"
import { formatPhoneInput } from "@/lib/phone-format"
import { cn } from "@/lib/utils"

type NativeInputProps = React.ComponentProps<"input">
type SearchInputProps = Omit<NativeInputProps, "type" | "value" | "defaultValue" | "onChange"> & {
  value?: string
  defaultValue?: string
  onValueChange?: (value: string) => void
  appearance?: "outline" | "white"
}
type ClearableInputProps = NativeInputProps & { clearable?: boolean; mask?: "phone" | "kpp"; loadingLabel?: string }
type InputProps = (ClearableInputProps & { variant?: "default" }) | (SearchInputProps & { variant: "search" })

function Input(props: InputProps) {
  if (props.variant === "search") {
    const { variant, ...inputProps } = props
    return <SearchInput {...inputProps} />
  }
  const { variant, ...inputProps } = props
  return <ClearableInput {...inputProps} />
}

function formatMaskedValue(value: string, mask: "phone" | "kpp") {
  if (mask === "phone") return formatPhoneInput(value)
  const digits = value.replace(/\D/g, "")
  return digits.slice(0, 9).match(/.{1,3}/g)?.join("-") ?? ""
}

function ClearableInput({ clearable = true, mask, loadingLabel, value, defaultValue, onChange, ref, disabled, readOnly, type, ...props }: ClearableInputProps) {
  const inputRef = React.useRef<HTMLInputElement>(null)
  const [hasValue, setHasValue] = React.useState(Boolean(value ?? defaultValue))
  React.useImperativeHandle(ref, () => inputRef.current!)
  React.useEffect(() => {
    const input = inputRef.current
    const form = input?.form
    if (!form) return
    const reset = () => requestAnimationFrame(() => setHasValue(Boolean(input.value)))
    form.addEventListener("reset", reset)
    return () => form.removeEventListener("reset", reset)
  }, [])
  const supportsClear = clearable && !["file", "hidden", "checkbox", "radio", "range", "color", "submit", "reset", "button"].includes(type ?? "text")
  const filled = value !== undefined ? String(value).length > 0 : hasValue
  const showClear = supportsClear && filled && !disabled && !readOnly
  const input = <InputControl aria-busy={loadingLabel ? true : undefined} {...props} ref={inputRef} value={value} defaultValue={defaultValue} type={type ?? (mask === "phone" ? "tel" : "text")}
    inputMode={props.inputMode ?? (mask === "phone" ? "tel" : mask === "kpp" ? "numeric" : undefined)}
    disabled={disabled} readOnly={readOnly}
    onChange={(event) => {
      const target = event.currentTarget
      if (mask) {
        const before = target.value.slice(0, target.selectionStart ?? target.value.length)
        target.value = formatMaskedValue(target.value, mask)
        const caret = formatMaskedValue(before, mask).length
        target.setSelectionRange(caret, caret)
      }
      onChange?.(event)
      setHasValue(Boolean(target.value))
    }} />
  if (!supportsClear && !loadingLabel) return input
  return <div data-slot="input-control" className="input-control" data-clearable={showClear || Boolean(loadingLabel) || undefined}>
    {input}
    {loadingLabel ? <span className="search-input-icon"><Spinner aria-label={loadingLabel} className="size-(--size-16)"/></span>
    : showClear && <Button type="button" variant="ghost" size="icon-sm" className="input-clear" aria-label="Очистить поле" aria-controls={props.id}
      onMouseDown={(event) => event.preventDefault()} onClick={() => {
        const element = inputRef.current
        if (!element) return
        const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")?.set
        setter?.call(element, "")
        element.dispatchEvent(new Event("input", { bubbles: true }))
        element.focus()
      }}><CloseIcon /></Button>}
  </div>
}

function SearchInput({ value, defaultValue = "", onValueChange, disabled, readOnly, appearance = "outline", ...props }: SearchInputProps) {
  const [uncontrolledValue, setUncontrolledValue] = React.useState(defaultValue)
  const containerRef = React.useRef<HTMLDivElement>(null)
  const query = value ?? uncontrolledValue

  function updateQuery(next: string) {
    if (value === undefined) setUncontrolledValue(next)
    onValueChange?.(next)
  }

  return (
    <div className="search-input" data-appearance={appearance} ref={containerRef}>
      <InputControl {...props} type="search" value={query} disabled={disabled} readOnly={readOnly}
        onChange={(event) => updateQuery(event.currentTarget.value)} />
      {query && !readOnly ? (
        <Button type="button" variant="ghost" size="icon-sm" className="search-input-clear"
          aria-label="Очистить поиск" disabled={disabled} onClick={() => {
            updateQuery("")
            containerRef.current?.querySelector("input")?.focus()
          }}>
          <CloseIcon />
        </Button>
      ) : <span className="search-input-icon"><SearchIcon /></span>}
    </div>
  )
}

function InputControl({ className, type, ...props }: NativeInputProps) {
  return (
    <InputPrimitive
      type={type}
      data-slot="input"
      className={cn(
        "h-(--control-default) w-full min-w-0 rounded-lg border border-input bg-transparent px-(--field-padding-inline) [font:var(--type-14)] text-foreground outline-none file:inline-flex file:h-7 file:border-0 file:bg-transparent file:[font:var(--type-14)] file:text-foreground placeholder:text-(--text-caption) [@media(hover:hover)]:[&:hover:not(:disabled,:focus,[aria-invalid=true])]:border-(--icon-subtle) focus:border-ring disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-50 aria-invalid:border-destructive dark:aria-invalid:border-destructive/50",
        className
      )}
      {...props}
    />
  )
}

export { Input }
