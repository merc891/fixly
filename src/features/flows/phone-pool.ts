import { today } from '@/lib/date-format'
import { formatStoredPhone } from '@/lib/phone-format'
import { occupiedNumbers, phoneDigits, phoneLines, workingLine, type Flow, type PhoneLine } from './flows-data'

export const poolLimit = 10

// Until the telephony directory is connected, model already verified lines in this demo session.
const directoryKey = 'fixly-preview-verified-phones-v1'
const initialDirectory: PhoneLine[] = ['+7 (495) 230-18-41', '+7 (495) 230-18-42', '+7 (812) 310-26-10']
  .map(number => ({number, method:'uri', date:today()}))

function phoneDirectory() {
  const saved: PhoneLine[] = JSON.parse(sessionStorage.getItem(directoryKey) ?? 'null') ?? initialDirectory
  return new Map(saved.map(line => [phoneDigits(line.number), {...line, number: formatStoredPhone(line.number)}]))
}

export function syncPhoneDirectory(flows: Flow[]) {
  const directory = phoneDirectory()
  for (const flow of flows) {
    for (const line of phoneLines(flow)) {
      if (line.method === 'system') continue
      const key = phoneDigits(line.number)
      if (workingLine(line)) directory.set(key, line)
      else directory.delete(key)
    }
  }
  sessionStorage.setItem(directoryKey, JSON.stringify([...directory.values()]))
}

export function freeFixlyNumbers(busy: ReturnType<typeof occupiedNumbers>, directory = phoneDirectory()) {
  return Array.from({length: 100}, (_, index) =>
    '+7 (495) 790-15-' + String(index).padStart(2, '0')
  ).filter(candidate => !busy.has(phoneDigits(candidate)) && !directory.has(phoneDigits(candidate)))
}

export function fixlyLine(flow: Flow, number: string): PhoneLine {
  return {number, method:'system', date:today(),
    expires:flow.status === 'draft' ? Date.now() + 3 * 3600000 : undefined}
}

export function poolOptions(flow: Flow, flows: Flow[]) {
  const busy = occupiedNumbers(flows, flow.id)
  const directory = phoneDirectory()
  const own = [...directory.values()].filter(line => !busy.has(phoneDigits(line.number)))
  // Include assigned personal numbers even when their connection is currently down.
  const assigned = new Map<string, {number: string, owner: Flow}>()
  for (const owner of flows) {
    for (const line of phoneLines(owner)) {
      const key = phoneDigits(line.number)
      if (line.method !== 'system' && busy.get(key) === owner) assigned.set(key, {number:line.number, owner})
    }
  }
  return {own, free:freeFixlyNumbers(busy, directory), busy, assigned}
}
