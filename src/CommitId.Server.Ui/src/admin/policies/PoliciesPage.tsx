import PolicyList from './PolicyList.tsx'

// The page at /admin-dashboard/policies, from the side menu: every policy (PolicyList). The same list,
// narrowed to one repo, is the Policies tab of its Manage Access page.
export default function PoliciesPage() {
  return (
    <main className="page">
      <h1>Policies</h1>
      <PolicyList />
    </main>
  )
}
