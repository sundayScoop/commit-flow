import { createContext } from 'react'

/** The names of roles that are only global, for the diagram to mark. */
export const GlobalRolesContext = createContext<ReadonlySet<string>>(new Set())
