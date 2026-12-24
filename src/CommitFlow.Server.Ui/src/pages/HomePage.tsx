import { useTideCloak } from '@tidecloak/react'

// The page at /home, where everyone lands once signed in: greets them.
export default function HomePage() {
  const { getValueFromIdToken } = useTideCloak()

  // Standard OpenID claims, best first.
  const name = [getValueFromIdToken('name'), getValueFromIdToken('given_name'), getValueFromIdToken('preferred_username')]
    .find((value): value is string => typeof value === 'string' && value !== '')

  return (
    <main className="page">
      <h1>{name ? `Hello, ${name}` : 'Hello'}</h1>
    </main>
  )
}
