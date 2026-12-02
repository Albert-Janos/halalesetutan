import { estimatePrice, formatFt, formatQuantity, lineDescription, needsRemoval, parseEstimate, quantity } from '../estimate.ts'
import type { Estimate } from '../estimate.ts'
import { flows, items, removal, resolveService } from '../pricing.config.ts'
import type { EstimateInput, Item } from '../pricing.config.ts'
import { measure } from './measurement.ts'
import { wireQuoteForm } from './quote-form.ts'

export function wireCalculator(root: HTMLElement) {
  const find = <T extends HTMLElement = HTMLElement>(key: string) => root.querySelector<T>(key)!
  const stages = [...root.querySelectorAll<HTMLElement>('[data-stage]')]
  const next = find<HTMLButtonElement>('[data-next]')
  const back = find<HTMLButtonElement>('[data-back]')
  const floor = find<HTMLInputElement>('[data-floor]')
  const lift = find<HTMLSelectElement>('[data-lift]')
  const zone = find<HTMLSelectElement>('[data-zone]')
  const dialog = find<HTMLDialogElement>('dialog')
  const entries = {} as Partial<Record<Item, string>>
  const extras = new Set<Item>()
  let selected = resolveService(root.dataset.prefill ? new URLSearchParams(location.search).get('service') : null)
  let stage = 1
  let started = false
  let dirty = false
  let result: Estimate | undefined
  let approved: Estimate | undefined
  let calculation: EstimateInput | undefined

  const announce = (message: string) => {
    const feedback = find('[data-calc-message]')
    feedback.hidden = !message
    feedback.textContent = message
  }

  function path() {
    const flow = selected && flows[selected]
    return [1, ...(flow && flow.work.length ? [2] : []), ...(flow && flow.extras.length ? [3] : []), 4, 5, 6]
  }

  const displayedStep = () => path().indexOf(stage) + 1

  function activeItems(): readonly Item[] {
    const flow = selected && flows[selected]
    if (!flow) return []
    return [...flow.work, ...flow.extras.filter(id =>
      (selected === 'halaleset' && (removal as readonly Item[]).includes(id)) ? dirty : extras.has(id))]
  }

  function context(partial: boolean): EstimateInput | null {
    const amounts: EstimateInput['amounts'] = {}
    for (const id of activeItems()) {
      const amount = quantity(entries[id]?.trim() || '0', id === 'textiles')
      if (amount === null && !partial) return null
      if (amount) amounts[id] = amount
    }
    const raw = {
      service: selected, amounts, zone: zone.value || null, floor: floor.value === '' ? null : quantity(floor.value, true, 100),
      lift: lift.value === '' ? null : lift.value === 'yes',
    }
    return parseEstimate(raw, partial)
  }

  function quantityField(id: Item) {
    const entry = find<HTMLTemplateElement>(`[data-item="${id}"]`).content.firstElementChild!.cloneNode(true) as HTMLElement
    const input = entry.querySelector<HTMLInputElement>('input')!
    input.value = entries[id] ?? '0'
    input.addEventListener('input', () => { entries[id] = input.value })
    for (const button of entry.querySelectorAll<HTMLButtonElement>('[data-delta]')) {
      button.addEventListener('click', () => {
        const delta = Number(button.dataset.delta) * (id === 'textiles' ? 1 : .5)
        const current = quantity(input.value, id === 'textiles') ?? 0
        input.value = formatQuantity(Math.max(0, Math.min(10000, current + delta))).replace(/\s/g, '')
        entries[id] = input.value
      })
    }
    return entry
  }

  function renderQuestions() {
    if (!selected) return
    const flow = flows[selected]
    find('[data-work]').replaceChildren(...flow.work.map(quantityField))
    find('[data-switch]').hidden = selected !== 'hagyatek'
    find('[data-surface-tip]').hidden = !(flow.work as readonly Item[]).some(id => id === 'surface' || id === 'fluidSurface')
    find('[data-volume-tip]').hidden = !(flow.work as readonly Item[]).some(id => (removal as readonly Item[]).includes(id))
    find('[data-removal-toggle]').hidden = selected !== 'halaleset'
    find<HTMLInputElement>('[name="dirty-removal"][value="yes"]').checked = dirty
    find<HTMLInputElement>('[name="dirty-removal"][value="no"]').checked = !dirty
    find('[data-extra-title]').textContent = selected === 'fertotlenites' ? 'Válassza ki a kezeléseket' : 'Kiegészítő szolgáltatások'
    find('[data-extras]').replaceChildren(...flow.extras.flatMap(id => {
      if (selected === 'halaleset' && (removal as readonly Item[]).includes(id)) return dirty ? [quantityField(id)] : []
      const section = document.createElement('div')
      const label = document.createElement('label')
      const checkbox = document.createElement('input')
      const field = quantityField(id)
      checkbox.type = 'checkbox'
      checkbox.checked = extras.has(id)
      field.hidden = !checkbox.checked
      checkbox.addEventListener('change', () => {
        if (checkbox.checked) extras.add(id)
        else extras.delete(id)
        field.hidden = !checkbox.checked
      })
      label.append(checkbox, ' ' + items[id].label)
      section.append(label, field)
      return [section]
    }))
  }

  function show(step: number, focus = true) {
    stage = step
    announce('')
    stages.forEach(section => { section.hidden = Number(section.dataset.stage) !== step })
    const steps = path()
    find('[data-step-label]').textContent = `${displayedStep()}. lépés / ${steps.length}`
    next.hidden = step >= 5
    next.disabled = step === 1 && !selected
    next.textContent = step === 4 ? 'Becsült ár megtekintése' : 'Tovább'
    back.hidden = step === 1 || step === 6
    if (step === 4) {
      find('[data-access]').hidden = !needsRemoval(context(true)?.amounts ?? {})
      find('[data-lift-label]').hidden = !(Number(floor.value) > 0)
    }
    if (focus) stages.find(section => !section.hidden)?.querySelector('h3')?.focus()
  }

  function select(service: NonNullable<typeof selected>, preserveNormal = false) {
    if (!started) measure('calculator_start')
    started = true
    if (selected !== service) {
      const normal = entries.normal
      for (const id of Object.keys(entries) as Item[]) delete entries[id]
      if (preserveNormal) entries.normal = normal
      extras.clear()
      dirty = false
      if (!preserveNormal) {
        floor.value = ''
        lift.value = ''
      }
    }
    selected = service
    find<HTMLInputElement>(`[name="price-service"][value="${service}"]`).checked = true
    next.disabled = false
    renderQuestions()
    measure('calculator_service_selected')
  }

  function render(estimate: Estimate) {
    const rows = (selector: string, values: [string, string][]) => {
      find(selector).replaceChildren(...values.map(([label, amount]) => {
        const row = document.createElement('div')
        const term = document.createElement('dt')
        const description = document.createElement('dd')
        term.textContent = label
        description.textContent = amount
        row.append(term, description)
        return row
      }))
    }
    find('[data-result-service]').textContent = selected ? flows[selected].title : ''
    rows('[data-lines]', [
      ...estimate.fees.map((fee): [string, string] => [fee.label, lineDescription(fee)]),
      ...(estimate.material ? [['Munkavégzési segédanyagok kezelése', formatFt(estimate.material)] as [string, string]] : []),
    ])
    rows('[data-subtotals]', [
      ['Nettó munkadíj', formatFt(estimate.work)], ['Nettó kiegészítők', formatFt(estimate.extras)],
      ...(needsRemoval(calculation?.amounts ?? {}) ? [['Nettó emeleti felár', formatFt(estimate.floor)] as [string, string]] : []),
      ['Nettó kiszállás', formatFt(estimate.travel)], ['Nettó összesen', formatFt(estimate.net)],
      [`ÁFA (${estimate.vatPercent}%)`, formatFt(estimate.vat)],
    ])
    find('[data-gross]').textContent = formatFt(estimate.gross)
  }

  for (const control of root.querySelectorAll<HTMLInputElement>('[name="price-service"]')) {
    control.addEventListener('change', () => {
      const service = resolveService(control.value)
      if (service) select(service)
    })
  }
  for (const control of root.querySelectorAll<HTMLInputElement>('[name="dirty-removal"]')) {
    control.addEventListener('change', () => { dirty = control.value === 'yes'; renderQuestions() })
  }
  find('[data-switch]').addEventListener('click', () => { select('kiurites', true); show(2) })
  floor.addEventListener('input', () => { find('[data-lift-label]').hidden = !(Number(floor.value) > 0) })
  back.addEventListener('click', () => { const steps = path(); show(steps[steps.indexOf(stage) - 1]) })
  next.addEventListener('click', () => {
    const steps = path()
    if (stage === 1 && selected && !started) select(selected)
    if ((stage === 2 || stage === 3) && activeItems().some(id => quantity(entries[id]?.trim() || '0', id === 'textiles') === null)) {
      announce('Ellenőrizze a mennyiségeket. A zsákszám csak egész szám lehet.')
      return
    }
    if (stage === 4) {
      if (zone.value === 'outside') {
        announce('Ez a helyszín kívül esik a szolgáltatási területen. Kérjen visszahívást vagy egyeztessen telefonon.')
        return
      }
      const input = context(false)
      if (!input) {
        announce('Ellenőrizze a kiszállási területet, a megadott mennyiségeket és elszállításnál az emeletet, illetve a liftet. Legalább egy munkatétel szükséges.')
        return
      }
      calculation = input
      result = estimatePrice(input)
      approved = undefined
      render(result)
      measure('calculator_completed')
    }
    show(steps[steps.indexOf(stage) + 1])
  })
  find('[data-request]').addEventListener('click', () => {
    if (!result || !selected) return
    approved = result
    find('[data-approved]').textContent = `${flows[selected].title} · Bruttó becsült végösszeg: ${formatFt(result.gross)}`
    show(6)
    measure('service_request_started')
  })
  find('[data-view-result]').addEventListener('click', () => show(5))
  find('[data-callback]').addEventListener('click', () => {
    dialog.showModal()
    measure('callback_request_started')
  })
  find('[data-close]').addEventListener('click', () => dialog.close())
  wireQuoteForm(find<HTMLFormElement>('form[data-kind="service"]'), () => ({ estimate: calculation, approved, step: displayedStep() }), (updated, message) => {
    result = updated
    approved = undefined
    render(updated)
    show(5)
    announce(message)
  })
  wireQuoteForm(find<HTMLFormElement>('form[data-kind="callback"]'), () => ({ estimate: context(true) ?? undefined, step: displayedStep() }))
  if (selected) {
    find<HTMLInputElement>(`[name="price-service"][value="${selected}"]`).checked = true
    renderQuestions()
  }
  show(1, false)
  root.classList.add('is-interactive')
}
