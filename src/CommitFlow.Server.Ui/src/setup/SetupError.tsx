import type { ReactNode } from 'react'
import SetupHelp from './SetupHelp.tsx'

// What went wrong, with what to try.
export default function SetupError({ children }: { children: ReactNode }) {
  return (
    <>
      <p className="message error" role="alert">{children}</p>
      <SetupHelp />
    </>
  )
}
