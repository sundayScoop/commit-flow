import SectionTabs from '../components/SectionTabs.tsx'
import { ADMIN_SECTIONS } from './sections.ts'

// The page at /admin-dashboard: one tab per section in sections.ts. Nothing here changes when a section is added.
export default function AdminDashboard() {
  return (
    <main className="page">
      <h1>Admin dashboard</h1>
      <SectionTabs label="Admin sections" sections={ADMIN_SECTIONS} props={{}} />
    </main>
  )
}
