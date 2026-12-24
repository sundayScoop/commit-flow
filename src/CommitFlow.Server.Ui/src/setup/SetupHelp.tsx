// What to know when setup doesn't go as planned. Folded away, as most people won't need it.
export default function SetupHelp() {
  return (
    <details className="setup-help">
      <summary>Something not working?</summary>
      <ul>
        <li>Setup carries on where it was, also after a restart. Use the same browser until it's finished.</li>
        <li>
          To start again from nothing, run <code>docker compose down -v</code> and
          then <code>docker compose up --build</code>. This deletes the realm and all of Commit Flow's data.
        </li>
        <li>
          If you run the server with <code>dotnet run</code>, also
          delete <code>tidecloak-server.json</code>, <code>tidecloak-ui.json</code> and <code>setup-session</code> from
          its folder to start again.
        </li>
        <li>
          TideCloak's own admin console is at <a href="http://localhost:8080" target="_blank" rel="noreferrer">localhost:8080</a>:{' '}
          <strong>admin</strong> / <strong>password</strong>. Setup doesn't change that login.
        </li>
      </ul>
    </details>
  )
}
