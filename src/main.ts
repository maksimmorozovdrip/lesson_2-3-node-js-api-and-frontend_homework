import './style.css'
import type { Snapshot } from '../shared/loan.ts'
import { getSnapshot, issue, takeBack } from './api.ts'
import { renderLedger } from './ledger.ts'

document.querySelector<HTMLDivElement>('#app')!.innerHTML = `
  <main>
    <header><p class="eyebrow">МЕДИАЛАБОРАТОРИЯ · ПУНКТ ВЫДАЧИ</p>
      <h1>Микрофоны для команды</h1>
      <p>Одна запись — выдача от 1 до 3 микрофонов одному получателю.</p></header>
    <section class="stats" aria-label="Количество оборудования">
      <p>Всего в фонде<strong id="stock">—</strong></p>
      <p>На руках<strong id="issued">—</strong></p>
      <p>Доступно<strong id="available">—</strong></p>
    </section>
    <section class="panel"><h2>Новая выдача</h2>
      <form id="form" novalidate><fieldset id="fields" disabled>
        <label>Получатель<input name="borrower" autocomplete="name" placeholder="Имя получателя"></label>
        <label>Количество<input name="quantity" type="number" min="1" max="3" step="1" value="1"></label>
        <button type="submit">Выдать</button>
      </fieldset></form>
      <p id="message" role="status" aria-live="polite">Загрузка…</p>
    </section>
    <section class="panel">
      <div class="toolbar"><h2>Журнал выдач</h2><button id="reload" type="button">Обновить журнал</button></div>
      <p id="list-note">Данные ещё не получены.</p>
      <div class="table-wrap"><table><thead><tr><th>Получатель</th><th>Количество</th><th>Статус</th><th>Действие</th></tr></thead><tbody id="ledger"></tbody></table></div>
    </section>
    <p class="hint">История возвратов остаётся в журнале. Обновление запрашивает данные сервера.</p>
  </main>`

const form = document.querySelector<HTMLFormElement>('#form')!
const fields = document.querySelector<HTMLFieldSetElement>('#fields')!
const reload = document.querySelector<HTMLButtonElement>('#reload')!
const message = document.querySelector<HTMLElement>('#message')!
const ledger = document.querySelector<HTMLElement>('#ledger')!
const note = document.querySelector<HTMLElement>('#list-note')!
let snapshot: Snapshot | null = null
let busy = false

function show(text: string, error = false) {
  message.textContent = text
  message.classList.toggle('error', error)
}
function render() {
  fields.disabled = busy || snapshot === null
  reload.disabled = busy
  document.querySelector('#stock')!.textContent = snapshot ? String(snapshot.stock) : '—'
  renderLedger(ledger, snapshot?.loans ?? [], busy, id => { if (!busy) void submitReturn(id) })
    let activemics = 0;
  let available = 0;
if(snapshot!== null){
  snapshot.loans.forEach(loan =>{if (loan.status === "active"){activemics+=loan.quantity}} )
 available = snapshot.stock - activemics}
    document.querySelector('#issued')!.textContent = `${activemics}`
  document.querySelector('#available')!.textContent = `${available}`
}
function setBusy(value: boolean) { busy = value; render() }

// Готовая загрузка: при отказе оставляет последнее полученное состояние.
async function load() {
  if (busy) return
  setBusy(true)
  show('Загрузка…')
  try {
    snapshot = await getSnapshot()
    note.textContent = snapshot.loans.length ? '' : 'Журнал пуст.'
    show('Журнал загружен.')
  } catch (error) {
    show(error instanceof Error ? error.message : 'Не удалось загрузить журнал.', true)
    note.textContent = snapshot ? 'Показаны последние загруженные данные.' : 'Данные ещё не получены.'
  } finally { setBusy(false) }
}

form.addEventListener('submit', event => {
  event.preventDefault()
  if (!busy && snapshot) void submitIssue()
})
reload.addEventListener('click', () => { void load() })

// А3–А4: обработчики выдачи и возврата пока не подключены к API.
async function submitIssue() {
  const borrower = form.querySelector<HTMLInputElement>('input[name="borrower"]')!
  const quantity = form.querySelector<HTMLInputElement>('input[name="quantity"]')!
  const name = borrower.value
  const count = quantity.valueAsNumber
  if (busy) return
  setBusy(true)
  show('Выдаем микрофоны…')
  try {
      const createdLoan = await issue({ borrower: name, quantity: count })
      borrower.value= ""
      quantity.valueAsNumber = 1
      show("Микрофоны выданы")
    if(snapshot) snapshot.loans.push(createdLoan)
  } catch (error) {
    show(error instanceof Error ? error.message : 'Не удалось выдать микрофоны', true)
  } finally { setBusy(false) }
}
async function submitReturn(_id: string) {
  if (busy) return
  setBusy(true)
  try{
    const updateloan = await takeBack(_id);
    if(snapshot){
      const index = snapshot.loans.findIndex(loan => _id === loan.id)
      if(index !== -1){
        snapshot.loans[index] = updateloan;
      }
    }
    show("Микрофоны возвращены")

  } catch(error){
show(error instanceof Error ? error.message : "Не удалось вернуть микрофоны", true)
  }
  finally{
    setBusy(false)
  }
}
void load()

