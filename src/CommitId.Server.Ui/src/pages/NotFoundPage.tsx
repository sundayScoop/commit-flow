import { href } from '../routing/href.ts'

// Any path routes.tsx doesn't have.
export default function NotFoundPage() {
  return (
    <main className="page">
      <h1>Page not found</h1>
      <p>There's no page at this address.</p>
      <a href={href('/home')}>Back to your home page</a>
    </main>
  )
}
