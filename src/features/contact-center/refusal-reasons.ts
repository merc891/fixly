export const refusalReasons = {
  spam: 'Спам',
  duplicate: 'Дубль',
  unreachable: 'Не удалось связаться',
  geography: 'Неверное гео',
  reconsidered: 'Передумал',
  otherProvider: 'Другой мастер',
} as const

export type RefusalReason = keyof typeof refusalReasons
export const refusalReasonKeys = Object.keys(refusalReasons) as RefusalReason[]
