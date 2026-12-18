import { href } from '../routing/href.ts'
import type { AdminSectionId } from './sections.ts'

// Kept apart from sections.ts, and importing only its types: the sections themselves link to each other, and
// importing sections.ts from them would make an import cycle.

/**
 * The URL of the admin dashboard with this tab open, e.g. /admin-dashboard#approvals. Use it as a plain link:
 * on the dashboard it switches tab in place, anywhere else it opens the dashboard there.
 */
export function adminSectionHref(id: AdminSectionId): string {
  return `${href('/admin-dashboard')}#${id}`
}
