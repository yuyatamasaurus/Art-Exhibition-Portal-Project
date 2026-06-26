"use client"

export function RadioBar({
  label,
  options,
  value,
  onChange,
  selectedColors,
  required,
}: {
  label: string
  options: string[]
  value: string | null
  onChange: (v: string | null) => void
  selectedColors?: string[]
  required?: boolean
}) {
  return (
    <div>
      <p className="text-xs font-semibold text-gray-500 mb-1.5">
        {label}
        {required && <span className="ml-1 text-red-400">*</span>}
      </p>
      <div className="flex rounded-lg border border-gray-200 overflow-hidden bg-white">
        {options.map((opt, i) => {
          const selected = value === opt
          const selectedClass = selectedColors?.[i] ?? "bg-green-700 text-white"
          return (
            <button
              key={opt}
              type="button"
              onClick={() => onChange(selected ? null : opt)}
              className={[
                "flex-1 py-2 px-1 text-center text-xs leading-snug transition-colors",
                i > 0 ? "border-l border-gray-200" : "",
                selected ? `${selectedClass} font-medium` : "text-gray-500 hover:bg-gray-50",
              ].join(" ")}
            >
              {opt}
            </button>
          )
        })}
      </div>
    </div>
  )
}
