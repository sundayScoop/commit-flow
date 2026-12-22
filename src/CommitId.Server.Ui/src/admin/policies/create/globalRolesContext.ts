import { createContext } from 'react'

/**
 * The names of the roles that are only global, for the diagram's steps to mark (StepNode.tsx): a step holds just its
 * role's name. Provided by PolicyEditorPage; empty until the roles have loaded. A context, as React Flow renders the steps.
 */
export const GlobalRolesContext = createContext<ReadonlySet<string>>(new Set())
