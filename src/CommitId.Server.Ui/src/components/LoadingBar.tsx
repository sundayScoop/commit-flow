// A thin indeterminate progress bar: something is loading, with no telling how far along it is.
// Sized by its container; see .loading-bar in app.css.
export default function LoadingBar() {
  return (
    <div className="loading-bar" role="progressbar" aria-label="Loading">
      <div className="loading-bar-fill" />
    </div>
  )
}
