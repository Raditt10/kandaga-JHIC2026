"use client"

import React, { useState, useRef, useEffect } from "react"
import { ChevronDown, Check } from "lucide-react"

export interface FilterOption<T extends string = string> {
  value: T
  label: string
  count?: number | string
  icon?: React.ComponentType<{ className?: string }>
}

export interface FilterDropdownProps<T extends string = string> {
  value: T
  onChange: (value: T) => void
  options: FilterOption<T>[]
  label?: string
  placeholder?: string
  className?: string
  /** Bawaannya rata kiri di HP dan rata kanan di layar yang lebih lebar. */
  align?: "left" | "right"
  disabled?: boolean
  size?: "sm" | "md"
  icon?: React.ComponentType<{ className?: string }> | null
  buttonClassName?: string
}

export function FilterDropdown<T extends string = string>({
  value,
  onChange,
  options,
  label,
  placeholder = "Pilih filter",
  className = "",
  align,
  disabled = false,
  size = "md",
  icon: TriggerIcon = null,
  buttonClassName = "",
}: FilterDropdownProps<T>) {
  const [isOpen, setIsOpen] = useState(false)
  const dropdownRef = useRef<HTMLDivElement>(null)

  // Close dropdown when clicking outside
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false)
      }
    }

    if (isOpen) {
      document.addEventListener("mousedown", handleClickOutside)
    }
    return () => {
      document.removeEventListener("mousedown", handleClickOutside)
    }
  }, [isOpen])

  // Close on Escape key
  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setIsOpen(false)
      }
    }

    if (isOpen) {
      document.addEventListener("keydown", handleKeyDown)
    }
    return () => {
      document.removeEventListener("keydown", handleKeyDown)
    }
  }, [isOpen])

  const selectedOption = options.find((opt) => opt.value === value)

  const sizeClasses =
    size === "sm"
      ? "px-3 py-1.5 text-sm rounded-lg gap-1.5"
      : "px-3.5 py-2 text-sm rounded-lg gap-2"

  return (
    <div ref={dropdownRef} className={`relative inline-block w-fit text-left ${className}`}>
      {/* Trigger Button */}
      <button
        type="button"
        onClick={() => !disabled && setIsOpen((prev) => !prev)}
        disabled={disabled}
        aria-haspopup="listbox"
        aria-expanded={isOpen}
        className={`group inline-flex items-center font-medium transition cursor-pointer select-none ${sizeClasses} ${
          isOpen
            ? "border-primary ring-2 ring-primary/20 bg-primary/5 text-primary"
            : "border-ink-150 bg-white text-ink-700 hover:border-primary/50 hover:text-ink-900 border"
        } ${disabled ? "opacity-50 cursor-not-allowed" : ""} ${buttonClassName}`}
      >
        {TriggerIcon && (
          <TriggerIcon
            className={`w-3.5 h-3.5 shrink-0 transition-colors ${
              isOpen ? "text-primary" : "text-ink-600 group-hover:text-primary"
            }`}
            aria-hidden="true"
          />
        )}

        <div className="flex items-center gap-1.5 truncate">
          {label && <span className="text-ink-600 text-xs font-medium">{label}:</span>}
          <span className="truncate text-ink">
            {selectedOption ? selectedOption.label : placeholder}
          </span>
          {selectedOption && selectedOption.count !== undefined && (
            <span className="tabular-nums text-ink-600">{selectedOption.count}</span>
          )}
        </div>

        <ChevronDown
          className={`w-3.5 h-3.5 text-ink-600 shrink-0 transition-transform duration-200 ${
            isOpen ? "rotate-180 text-primary" : "group-hover:text-ink-600"
          }`}
          aria-hidden="true"
        />
      </button>

      {/* Dropdown Menu */}
      {isOpen && (
        <div
          role="listbox"
          // Menu yang melewati tepi layar sempit digeser kembali ke dalam.
          ref={(el) => {
            if (!el) return
            const { left, right } = el.getBoundingClientRect()
            const lebih = Math.min(0, left - 8) || Math.max(0, right + 8 - document.documentElement.clientWidth)
            if (lebih) el.style.translate = `${-lebih}px`
          }}
          className={`absolute ${
            align ? (align === "left" ? "left-0" : "right-0") : "left-0 sm:left-auto sm:right-0"
          } mt-1.5 z-40 min-w-[200px] max-w-xs rounded-xl border border-ink-150 bg-white p-1.5 shadow-lg animate-in fade-in zoom-in-95 duration-150`}
        >
          <div data-lenis-prevent="true" className="space-y-0.5 max-h-60 overflow-y-auto">
            {options.map((opt) => {
              const isSelected = opt.value === value
              const Icon = opt.icon

              return (
                <button
                  key={opt.value}
                  type="button"
                  role="option"
                  aria-selected={isSelected}
                  onClick={() => {
                    onChange(opt.value)
                    setIsOpen(false)
                  }}
                  className={`w-full flex items-center justify-between gap-2.5 px-3 py-2 rounded-lg text-sm font-medium transition cursor-pointer select-none text-left ${
                    isSelected
                      ? "bg-ink-100 text-primary"
                      : "text-ink-700 hover:bg-ink-100/70 hover:text-ink-900"
                  }`}
                >
                  <div className="flex items-center gap-2 truncate">
                    {Icon && (
                      <Icon
                        className={`w-3.5 h-3.5 shrink-0 ${
                          isSelected ? "text-primary" : "text-ink-600"
                        }`}
                      />
                    )}
                    <span className="truncate">{opt.label}</span>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    {opt.count !== undefined && (
                      <span className="text-xs tabular-nums text-ink-600">{opt.count}</span>
                    )}
                    {isSelected && <Check className="w-3.5 h-3.5 shrink-0" />}
                  </div>
                </button>
              )
            })}
          </div>
        </div>
      )}
    </div>
  )
}
export default FilterDropdown
