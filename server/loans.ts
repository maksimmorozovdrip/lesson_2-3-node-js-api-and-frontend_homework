import type { Loan, Snapshot } from '../shared/loan.ts'
import { STOCK } from './seed.ts'
import { store } from './store.ts'
import { HttpError } from './http.ts'

// Чтение уже работает. Параметры URL понадобятся только для бонуса Д1.
export async function listLoans(_url: URL): Promise<Snapshot> {
  const statuses = _url.searchParams.getAll('status')
  if (statuses.length > 1) throw new HttpError(400, "INVALID_FILTER", "Неправильные фильтры в запросе")
    const filter = statuses[0];
    if(!(filter === "active" || filter === "returned" || filter === "all" || filter === undefined)){
      throw new HttpError(400, "INVALID_FILTER", "Неправильные фильтры в запросе")
    }
    const loans = await store.list()
    if(filter === "active" || filter === "returned"){
      const result = loans.filter(loan => loan.status === filter)
      return {stock: STOCK, loans: result}
    }
  return { stock: STOCK, loans }
}

// А1: проверка выдачи и доступного остатка.
// Сетевой ввод недоверенный; за изменение файла отвечает готовый store.edit.
export async function createLoan(_body: unknown): Promise<Loan> {
  if (_body === null || typeof _body !== 'object') {
    throw new HttpError(400, 'INVALID_INPUT', 'Некорректное тело запроса.')
  }
  if (Array.isArray(_body) || (!('borrower' in _body) || !('quantity' in _body))) {
    throw new HttpError(400, 'INVALID_INPUT', 'Некорректное тело запроса.')
  }
  const borrower = _body.borrower;
  if (typeof borrower !== "string" || borrower.trim() === '') {
    throw new HttpError(400, 'INVALID_INPUT', 'Некорректное имя пользователя')
  }
  borrower.trim();
  const quantity = _body.quantity;
  if (typeof quantity !== 'number' || !Number.isInteger(quantity)) {
    throw new HttpError(400, 'INVALID_INPUT', 'Количество должно быть числом')
  }
  if (quantity > 3 || quantity < 1) {
    throw new HttpError(400, 'INVALID_INPUT', 'Количество должно от 1 до 3')
  }

  

  return store.edit((draft) => {
    let onhand = 0;
    for (const loan of draft) {
      if (loan.status === "active") {
        onhand += loan.quantity;
      }
      console.log(loan.status, loan.quantity)
    }
    const available = STOCK - onhand;
    if (quantity > available) throw new HttpError(409, 'NOT_ENOUGH_STOCK', 'Не хватает микрофонов')
    const newLoan: Loan = {
      id: crypto.randomUUID(),
      borrower: borrower.trim(),
      quantity: quantity,
      status: 'active'
    }
    draft.push(newLoan)
    console.log(onhand)
    return newLoan
  })
}

// А2: возврат оборудования и повторный запрос.
export async function returnLoan(_id: string, _body: unknown): Promise<Loan> {
    if (_body === null || typeof _body !== 'object' || Array.isArray(_body)) {
    throw new HttpError(400, 'INVALID_RETURN', 'Некорректное тело запроса.')
  }
  if (!("status" in _body) || _body.status!== "returned"){
        throw new HttpError(400, 'INVALID_RETURN', 'Некорректный статус возврата')
  }

 return store.edit ((draft) => {
    const loan = draft.find((loan)=> {return loan.id === _id})
    if(loan === undefined) throw new HttpError(404, 'NOT_FOUND', 'Id заемщика не найден')
    loan.status = "returned"
  return loan
  })
}

