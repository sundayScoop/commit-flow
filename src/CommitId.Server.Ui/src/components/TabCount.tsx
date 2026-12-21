// How many things a tab holds, shown after its label: "Roles 4". Nothing while the count is unknown (loading, or
// failed: the tab's own list says why). The space before it keeps it a word apart in the tab's accessible name.
export default function TabCount({ count }: { count: number | null }) {
  if (count === null) return null
  return <>{' '}<span className="tab-count">{count}</span></>
}
