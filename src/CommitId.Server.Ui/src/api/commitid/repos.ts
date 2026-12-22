import type { HttpClient } from '../httpClient.ts'

// Git repositories in CommitId.Server's database. Each function takes the client from useHttpClient('').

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

/** Adds a repository, and returns it as saved. Rejects with a 409 HttpError when there is one with that name already. */
export function addRepo(server: HttpClient, repo: NewRepo): Promise<Repo> {
  return server.post<Repo>('/api/repos', repo)
}
