import type { HttpClient } from '../httpClient.ts'

// Git repositories in CommitFlow.Server's database. `server` is the client from useHttpClient('').

export type Repo = {
  id: number
  name: string
  url: string
}

export type NewRepo = Omit<Repo, 'id'>

/** Every repository: the server doesn't search or page them. */
export function getRepos(server: HttpClient, signal?: AbortSignal): Promise<Repo[]> {
  return server.get<Repo[]>('/api/repos', { signal })
}

/** Adds a repository. Rejects with a 409 HttpError if the name is taken. */
export function addRepo(server: HttpClient, repo: NewRepo): Promise<Repo> {
  return server.post<Repo>('/api/repos', repo)
}
