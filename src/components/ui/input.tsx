import * as React from "react"
import { Input as InputPrimitive } from "@base-ui/react/input"
import { CloseIcon, SearchIcon } from "@/components/fixly-icon"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"

type NativeInputProps = React.ComponentProps<"input">
type SearchInputProps = Omit<NativeInputProps, "type" | "value" | "defaultValue" | "onChange"> & {
  value?: string
  defaultValue?: string
  onValueChange?: (value: string) => void
  appearance?: "outline" | "white"
}
type InputProps = (NativeInputProps & { variant?: "default" }) | (SearchInputProps & { variant: "search" })

function Input(props: InputProps) {
  if (props.variant === "search") {
    const { variant, ...inputProps } = props
    return <SearchInput {...inputProps} />
  }
  const { variant, ...inputProps } = props
  return <InputControl {...inputProps} />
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
        "h-(--control-default) w-full min-w-0 rounded-lg border border-input bg-transparent px-3 [font:var(--type-14)] text-foreground transition-colors outline-none file:inline-flex file:h-7 file:border-0 file:bg-transparent file:[font:var(--type-14)] file:text-foreground placeholder:text-(--text-caption) [@media(hover:hover)]:[&:hover:not(:disabled,:focus,[aria-invalid=true])]:border-(--icon-subtle) focus:border-ring disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-50 aria-invalid:border-destructive dark:aria-invalid:border-destructive/50",
        className
      )}
      {...props}
    />
  )
}

export { Input }
