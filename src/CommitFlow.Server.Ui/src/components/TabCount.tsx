// A count after a tab's or button's label; nothing while it's unknown.
export default function TabCount({ count }: { count: number | null }) {
  if (count === null) return null
  return <>{' '}<span className="tab-count">{count}</span></>
}
