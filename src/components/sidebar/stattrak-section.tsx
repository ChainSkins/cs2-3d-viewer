import { NumberField } from '@/components/common/number-field'
import { Section } from '@/components/common/section'
import { SwitchField } from '@/components/common/switch-field'
import { STATTRAK_MAX } from '@/lib/viewer-state'

interface StatTrakSectionProps {
  /** The kill count, or null: no StatTrak module. */
  value: number | null
  onChange: (value: number | null) => void
}

/** The StatTrak module on the weapon and the kill count its display shows. */
export function StatTrakSection({ value, onChange }: StatTrakSectionProps) {
  return (
    <Section title="StatTrak™" collapsible={{ id: 'stattrak' }} aside={<span className="section-value font-mono">{value === null ? 'off' : value}</span>}>
      <div className="flex items-center justify-between gap-3">
        <SwitchField checked={value !== null} label="Kill counter" onChange={(on) => onChange(on ? 0 : null)} />
        {value !== null && (
          <NumberField label="Confirmed kills" value={value} min={0} max={STATTRAK_MAX} className="w-24" onChange={onChange} />
        )}
      </div>
    </Section>
  )
}
