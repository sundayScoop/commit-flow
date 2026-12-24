import { href } from '../routing/href.ts'

// The landing page, for anyone: points to sign-in and the docs.
export default function LandingPage() {
  return (
    <main className="hero">
      <h1>Commit Flow</h1>

      <a className="btn btn-white" href={href('/login')}>Click here to login</a>

      <a className="hero-link" href={href('/docs')}>
        Save time by looking at some docs <span aria-hidden="true">→</span>
      </a>
    </main>
  )
}
