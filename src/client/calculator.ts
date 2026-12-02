import { estimatePrice, formatFt, formatQuantity, lineDescription, needsRemoval, parseEstimate, quantity } from '../estimate.ts'
import type { Estimate } from '../estimate.ts'
import { combinedFlow, items, parseServices, removal, resolveServices, serviceNames } from '../pricing.config.ts'
import type { EstimateInput, Item, Service } from '../pricing.config.ts'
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
  const controls = [...root.querySelectorAll<HTMLInputElement>('[name="price-service"]')]
  let selected = resolveServices(root.dataset.prefill ? new URLSearchParams(location.search).get('service') : null)
  let flow = combinedFlow(selected)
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
    return [1, ...(flow.work.length ? [2] : []), ...(flow.extras.length ? [3] : []), 4, 5, 6]
  }

  const displayedStep = () => path().indexOf(stage) + 1

  function activeItems(): readonly Item[] {
    return [...flow.work, ...flow.extras.filter(id =>
      flow.optionalRemoval.includes(id) ? dirty : extras.has(id))]
  }

  function context(partial: boolean): EstimateInput | null {
    const amounts: EstimateInput['amounts'] = {}
    for (const id of activeItems()) {
      const amount = quantity(entries[id]?.trim() || '0', id === 'textiles')
      if (amount === null && !partial) return null
      if (amount) amounts[id] = amount
    }
    const raw = {
      services: selected, amounts, zone: zone.value || null, floor: floor.value === '' ? null : quantity(floor.value, true, 100),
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
    find('[data-work]').replaceChildren(...flow.work.map(quantityField))
    find('[data-switch]').hidden = !selected.includes('hagyatek') || selected.includes('kiurites')
    find('[data-surface-tip]').hidden = !flow.work.some(id => id === 'surface' || id === 'fluidSurface')
    find('[data-volume-tip]').hidden = !removal.some(id => flow.work.includes(id))
    find('[data-removal-toggle]').hidden = !flow.optionalRemoval.length
    find<HTMLInputElement>('[name="dirty-removal"][value="yes"]').checked = dirty
    find<HTMLInputElement>('[name="dirty-removal"][value="no"]').checked = !dirty
    find('[data-extra-title]').textContent = !flow.work.length ? 'Válassza ki a kezeléseket' : 'Kiegészítő szolgáltatások'
    find('[data-extras]').replaceChildren(...flow.extras.flatMap(id => {
      if (flow.optionalRemoval.includes(id)) return dirty ? [quantityField(id)] : []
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
    next.disabled = step === 1 && !selected.length
    next.textContent = step === 4 ? 'Becsült ár megtekintése' : 'Tovább'
    back.hidden = step === 1 || step === 6
    if (step === 4) {
      find('[data-access]').hidden = !needsRemoval(context(true)?.amounts ?? {})
      find('[data-lift-label]').hidden = !(Number(floor.value) > 0)
    }
    if (focus) stages.find(section => !section.hidden)?.querySelector('h3')?.focus()
  }

  function select(services: Service[]) {
    const previouslyActive = activeItems()
    selected = services
    flow = combinedFlow(selected)
    for (const id of extras) {
      if (!flow.extras.includes(id)) extras.delete(id)
    }
    const retained = previouslyActive.filter(id => flow.extras.includes(id) && (quantity(entries[id]) ?? 0) > 0)
    dirty = flow.optionalRemoval.length > 0 && (dirty || retained.some(id => flow.optionalRemoval.includes(id)))
    for (const id of retained) {
      if (!flow.optionalRemoval.includes(id)) extras.add(id)
    }
    const active = activeItems()
    for (const id of Object.keys(entries) as Item[]) {
      if (!active.includes(id)) delete entries[id]
    }
    if (!removal.some(id => active.includes(id))) {
      floor.value = ''
      lift.value = ''
    }
    for (const control of controls) control.checked = selected.some(id => id === control.value)
    renderQuestions()
  }

  function trackSelection() {
    if (!selected.length) return
    if (!started) measure('calculator_start')
    started = true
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
    find('[data-result-service]').textContent = serviceNames(selected)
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

  for (const control of controls) {
    control.addEventListener('change', () => {
      const services = parseServices(controls.filter(item => item.checked).map(item => item.value))
      if (!services) return
      select(services)
      show(1, false)
      trackSelection()
    })
  }
  for (const control of root.querySelectorAll<HTMLInputElement>('[name="dirty-removal"]')) {
    control.addEventListener('change', () => { dirty = control.value === 'yes'; renderQuestions() })
  }
  find('[data-switch]').addEventListener('click', () => {
    const services = parseServices([...selected.filter(id => id !== 'hagyatek'), 'kiurites'])
    if (!services) return
    select(services)
    trackSelection()
    show(2)
  })
  floor.addEventListener('input', () => { find('[data-lift-label]').hidden = !(Number(floor.value) > 0) })
  back.addEventListener('click', () => { const steps = path(); show(steps[steps.indexOf(stage) - 1]) })
  next.addEventListener('click', () => {
    const steps = path()
    if (stage === 1 && !started) trackSelection()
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
    if (!result || !selected.length) return
    approved = result
    find('[data-approved]').textContent = `${serviceNames(selected)} · Bruttó becsült végösszeg: ${formatFt(result.gross)}`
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
  select(selected)
  show(1, false)
  root.classList.add('is-interactive')
}
