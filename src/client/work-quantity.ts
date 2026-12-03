import { formatQuantity, quantity, remainingQuantity, splitRemoval, splitSurface } from '../estimate.ts'
import type { EstimateInput, Item } from '../pricing.config.ts'

export function workQuantity(root: HTMLElement, surface: boolean) {
  const find = <T extends HTMLElement = HTMLElement>(key: string) => root.querySelector<T>(key)!
  const fields = find('[data-group-fields]')
  const enable = find<HTMLInputElement>('[data-enable-group]')
  const total = find<HTMLInputElement>('[data-total]')
  const conditions = [...root.querySelectorAll<HTMLInputElement>('[data-conditions] input[type="radio"]')]
  const parts = [...root.querySelectorAll<HTMLInputElement>('[data-part]')]
  const presets = [...root.querySelectorAll<HTMLInputElement>('input[name$="-preset"]')]
  let allowed: readonly Item[] = []
  let required = false
  let canSwitch = false

  const preset = () => presets.find(control => control.checked)
  const condition = () => conditions.find(control => control.checked)?.value
  const enabled = () => allowed.length > 0 && (required || enable.checked)
  const readTotal = () => enabled() && preset() ? quantity(total.value) : null
  const splitValues = () => parts.map(input => input.closest<HTMLElement>('[data-part-label]')?.hidden ? 0 : quantity(input.value.trim() || '0'))

  function render() {
    root.hidden = !allowed.length
    fields.hidden = !enabled()
    find('[data-group-choice]').hidden = required
    find('[data-total-field]').hidden = !preset()
    const amount = readTotal()
    find('[data-conditions]').hidden = !amount
    const mixed = condition() === 'mixed'
    find('[data-split]').hidden = !mixed || !amount
    for (const input of conditions) {
      const shown = input.value === 'mixed' ? allowed.length > 1 : allowed.some(id => id === input.value)
      input.closest<HTMLElement>('label')!.hidden = !shown
      if (!shown) input.checked = false
    }
    const switchButton = root.querySelector<HTMLElement>('[data-switch]')
    if (switchButton) switchButton.hidden = !canSwitch
    for (const input of parts) {
      const label = input.closest<HTMLElement>('[data-part-label]')
      if (label) label.hidden = !allowed.some(id => id === input.dataset.part)
    }
    const values = splitValues()
    const remaining = amount === null || values.some(value => value === null)
      ? null : remainingQuantity(amount, values.map(value => value ?? 0))
    const display = find('[data-remaining]')
    display.textContent = remaining === null ? '' : remaining < 0
      ? 'A részösszeg meghaladja a teljes mennyiséget.'
      : `${surface ? 'Általánosan szennyezett felület' : 'Fennmaradó térfogat'}: ${formatQuantity(remaining)} ${surface ? 'm²' : 'm³'}`
  }

  for (const control of presets) control.addEventListener('change', () => {
    total.value = control.value === 'custom' ? '' : control.value
    render()
    total.focus()
  })
  root.addEventListener('input', render)

  return {
    configure(ids: readonly Item[], mandatory: boolean, switchAvailable: boolean) {
      if (required && !mandatory && readTotal()) enable.checked = true
      if (!ids.length) enable.checked = false
      allowed = ids
      required = mandatory
      canSwitch = switchAvailable
      render()
    },
    total: readTotal,
    amounts(): EstimateInput['amounts'] | null {
      if (!enabled()) return {}
      const amount = readTotal()
      const mode = condition()
      if (!amount || !mode) return null
      if (mode !== 'mixed') return { [mode]: amount }
      const values = splitValues()
      if (values.some(value => value === null)) return null
      const [first, second, third] = values
      return surface ? splitSurface(amount, first!) : splitRemoval(amount, first!, second!, third!)
    },
  }
}
