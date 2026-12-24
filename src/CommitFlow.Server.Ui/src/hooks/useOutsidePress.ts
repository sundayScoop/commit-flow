import { useEffect, useEffectEvent, type RefObject } from 'react'

/** While `active`, calls `onOutsidePress` when a press lands outside `ref`, e.g. to close a dropdown. */
export function useOutsidePress(ref: RefObject<HTMLElement | null>, active: boolean, onOutsidePress: () => void) {
  const pressedOutside = useEffectEvent(onOutsidePress)

  useEffect(() => {
    if (!active) return
    function onPointerDown(event: PointerEvent) {
      if (ref.current && !ref.current.contains(event.target as Node)) pressedOutside()
    }
    document.addEventListener('pointerdown', onPointerDown)
    return () => document.removeEventListener('pointerdown', onPointerDown)
  }, [active, ref])
}
