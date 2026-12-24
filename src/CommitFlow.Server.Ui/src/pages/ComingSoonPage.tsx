import { href } from '../routing/href.ts'

// A placeholder page, for a menu entry with no page of its own.
export default function ComingSoonPage({ title }: { title: string }) {
  return (
    <main className="page">
      <h1>{title}</h1>
      <p>Not built yet.</p>
      <a href={href('/home')}>Back to your home page</a>
    </main>
  )
}
