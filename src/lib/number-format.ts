/// <reference lib="es2023.intl" />

const number = new Intl.NumberFormat('ru-RU', { maximumFractionDigits: 0, useGrouping: 'min2' })
const plural = new Intl.PluralRules('ru')

export type CountForms = readonly [one: string, few: string, many: string]

export const formatNumber = (value: number) => number.format(value)

export function formatCount(value: number, [one, few, many]: CountForms) {
  const form = plural.select(value)
  return `${formatNumber(value)} ${form === 'one' ? one : form === 'few' ? few : many}`
}
