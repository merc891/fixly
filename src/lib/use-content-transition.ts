import { useLayoutEffect, useRef } from 'react'

export function useContentTransition<T extends HTMLElement>(contentKey: unknown) {
  const ref = useRef<T>(null)
  const previous = useRef(contentKey)

  useLayoutEffect(() => {
    if (Object.is(previous.current, contentKey)) return
    previous.current = contentKey
    const element = ref.current
    if (!element) return

    const styles = getComputedStyle(element)
    const duration = styles.getPropertyValue('--interaction-color-duration').trim()
    const easing = styles.getPropertyValue('--interaction-color-ease').trim()
    const milliseconds = parseFloat(duration) * (duration.endsWith('ms') ? 1 : 1000)
    const animation = element.animate([{ opacity: 0.6 }, { opacity: 1 }], { duration: milliseconds, easing })
    return () => animation.cancel()
  }, [contentKey])

  return ref
}
