/** What went wrong, in the error's own words. For anything thrown, which needn't be an Error. */
export function errorText(error: unknown): string {
  return error instanceof Error ? error.message : String(error)
}
