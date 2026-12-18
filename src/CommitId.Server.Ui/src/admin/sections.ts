import type { Section } from '../components/SectionTabs.tsx'
import ApprovalsBadge from './approvals/ApprovalsBadge.tsx'
import ApprovalsSection from './approvals/ApprovalsSection.tsx'
import ReposSection from './repos/ReposSection.tsx'
import UsersSection from './users/UsersSection.tsx'

/**
 * The admin dashboard's tabs, in display order; the first one opens by default.
 * To add a section: build its component in its own folder (as repos/ does) and add an entry here. Its tab and
 * heading appear on their own, and /admin-dashboard#<id> opens it (see adminSectionHref).
 */
export const ADMIN_SECTIONS = [
  { id: 'repos', label: 'Git Repos', Component: ReposSection },
  { id: 'users', label: 'Users', Component: UsersSection },
  { id: 'approvals', label: 'Approvals', Component: ApprovalsSection, Badge: ApprovalsBadge, placement: 'end' },
] as const satisfies readonly Section[]

export type AdminSectionId = (typeof ADMIN_SECTIONS)[number]['id']
