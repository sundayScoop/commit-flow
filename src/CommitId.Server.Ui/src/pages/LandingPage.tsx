import { href } from '../routing/href.ts'

// The page at /, for anyone: points to sign-in and the docs.
// Styled to the Tide style guide: a dark teal hero with white text and a white fill button (see styles/app.css).
export default function LandingPage() {
  return (
    <main className="hero">
      <h1>Commit ID</h1>

      <a className="btn btn-white" href={href('/login')}>Click here to login</a>

      <a className="hero-link" href={href('/docs')}>
        Save time by looking at some docs <span aria-hidden="true">→</span>
      </a>
    </main>
  )
}
