import { href } from '../routing/href.ts'

// Stands in for a page that's in the menu but not built yet. Replace it in routes.tsx once the page exists.
export default function ComingSoonPage({ title }: { title: string }) {
  return (
    <main className="page">
      <h1>{title}</h1>
      <p>Not built yet.</p>
      <a href={href('/home')}>Back to your home page</a>
    </main>
  )
}
