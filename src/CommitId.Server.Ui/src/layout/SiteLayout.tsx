import { useState, type ComponentType, type ReactNode } from 'react'
import { useTideCloak } from '@tidecloak/react'
import { href } from '../routing/href.ts'
import { SITE_NAV, currentNavHref, type NavLink } from './navigation.ts'

/** A badge to show on a menu link, by its href: a component, rendered inside the link. */
export type MenuBadges = Partial<Record<NavLink['href'], ComponentType>>

type SiteLayoutProps = {
  children: ReactNode
  /**
   * Badges on menu links, e.g. the pending-approvals count on Approvals. Wired where the menu is composed
   * (App.tsx), not in navigation.ts, so the menu itself stays free of features.
   */
  menuBadges?: MenuBadges
}

// Every page but those with layout 'none' in routes.tsx: the side menu, and the page beside it. On a narrow screen the menu becomes a
// bar across the top, opened with its Menu button.
export default function SiteLayout({ children, menuBadges = {} }: SiteLayoutProps) {
  const current = currentNavHref(window.location.pathname)
  const [menuOpen, setMenuOpen] = useState(false)
  const closeMenu = () => setMenuOpen(false)

  return (
    <div className="site-layout">
      {/* First thing a keyboard user reaches: straight past the menu to the page. */}
      <a className="skip-link" href="#content">Skip to content</a>

      <nav className={menuOpen ? 'side-nav is-open' : 'side-nav'} aria-label="Site">
        <div className="side-nav-top">
          <a className="side-nav-brand" href={href('/')}>Commit ID</a>
          <button
            className="side-nav-menu-button"
            type="button"
            aria-expanded={menuOpen}
            aria-controls="side-nav-menu"
            onClick={() => setMenuOpen(open => !open)}
          >
            Menu
          </button>
        </div>

        <div id="side-nav-menu" className="side-nav-menu">
          <ul className="side-nav-list">
            {SITE_NAV.map(entry =>
              'group' in entry ? (
                <li key={entry.group}>
                  <span className="side-nav-group" id={`nav-group-${entry.group}`}>{entry.group}</span>
                  <ul className="side-nav-list" aria-labelledby={`nav-group-${entry.group}`}>
                    {entry.links.map(link => (
                      <NavItem key={link.href} link={link} badges={menuBadges} current={current} onFollow={closeMenu} />
                    ))}
                  </ul>
                </li>
              ) : (
                <NavItem key={entry.href} link={entry} badges={menuBadges} current={current} onFollow={closeMenu} />
              ),
            )}
          </ul>
          <Account />
        </div>
      </nav>

      {/* tabIndex -1: the skip link can move focus here. */}
      <div id="content" className="site-content" tabIndex={-1}>
        {children}
      </div>
    </div>
  )
}

// onFollow closes the narrow-screen menu, so it isn't open if the browser's Back button brings this page back.
function NavItem({ link, badges, current, onFollow }: {
  link: NavLink
  badges: MenuBadges
  current: string | null
  onFollow: () => void
}) {
  const Badge = badges[link.href]
  return (
    <li>
      <a className="side-nav-link" href={link.href} aria-current={link.href === current ? 'page' : undefined} onClick={onFollow}>
        {link.label}
        {Badge && <Badge />}
      </a>
    </li>
  )
}

// Sign in or out, at the foot of the menu. Nothing until TideCloak knows which.
function Account() {
  const { authenticated, isInitializing, logout } = useTideCloak()
  if (isInitializing) return null
  return (
    <div className="side-nav-account">
      {authenticated
        ? <button className="side-nav-link" type="button" onClick={logout}>Log out</button>
        : <a className="side-nav-link" href={href('/login')}>Sign in</a>}
    </div>
  )
}
