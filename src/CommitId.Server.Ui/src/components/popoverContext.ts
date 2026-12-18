import { createContext } from 'react'

/** What a PopoverButton tells the popover it opened: its element id (the button points at it) and how to close it. */
export type PopoverContextValue = { id: string; close: () => void }

export const PopoverContext = createContext<PopoverContextValue | null>(null)
