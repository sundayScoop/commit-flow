# How the UI code is organised

Each layer depends only on the layers above it in this list.

| Folder | What goes there | Rule |
| --- | --- | --- |
| `api/` | The HTTP client, paging types, and one module per server resource (`api/tidecloak/users.ts`, `roles.ts`, ...; CommitId.Server's in `api/commitid/`). | No React except hooks. Functions take the client as their first argument. |
| `hooks/` | Reusable state logic with no markup: `usePagedSearch`, `useLoad`, `useAction`, `useForm`, `useLocationHash`, `useOutsidePress`. | No feature-specific code. |
| `components/` | Reusable UI: `SectionTabs`, `Tabs`, `DataTable`, `TextField`, `SelectField`, `RadioCards`, `MultiSelectField`, `SearchPickField`, `ConfirmModal`, `SubmitButton`, `SearchBar`, `SearchResults`, `Modal`, ... | Knows nothing about repos, users or TideCloak. |
| `routing/` | Matching the URL to a page (`Router.tsx`, `route.ts`) and `href()` for links. | Generic: the pages are listed in `routes.tsx`, and `App.tsx` hands the router the side menu. `href()` reads only the type of `routes.tsx`, to check links. |
| `layout/` | The frame around signed-in pages: the side menu (`SiteLayout.tsx`) and its links (`navigation.ts`). A link can carry a badge: they are wired in `App.tsx` (`MENU_BADGES`), so the menu stays free of features. | |
| `pages/` | Pages that belong to no feature: landing, login, home, "coming soon", not found. | |
| `admin/shared/` | What every admin screen uses: `useAdminSearch`, `useAdminLoad`, `useAdminAction`, `WriteOutcomeMessage`, `ConfirmWriteButton`, `missingRoleMessage`, the "Go to Approvals" link. | |
| `admin/<section>/` | One folder per admin screen: a page of its own — Git Repos (`repos/GitReposPage.tsx`), Users (`users/UsersPage.tsx`), Approvals (`approvals/ApprovalsPage.tsx`), Roles (`roles/RolesPage.tsx`), Policies (`policies/PoliciesPage.tsx`) — or Manage Access (`manage-access/`): its domain rules, its API calls, and its views. | Rules (validation, naming) in plain `.ts` files, apart from the views. |
| `admin/manage-access/` | The Manage Access page: the page's tabs in `ManageAccessPage.tsx`. Its Roles and Policies tabs are the lists from `roles/` and `policies/`; a tab only this page has would get a folder here. | Same as above. |
| `admin/roles/` | Roles: within one repo (`repo::<repo>::<role>`) or global, in every repo (`g-repo::<role>`). `role.ts` says what a role is: its realm role names, the GUID its realm roles share at the end of their descriptions (`<<GUID>>`; a realm role without one isn't a role here), and `groupRoles`, which puts one role's realm roles together. The list of roles is `RoleList.tsx`: on the Roles page (`RolesPage.tsx`, every role, one row each with every repo it's in) and on a repo's Manage Access Roles tab (`RepoRoleList.tsx`, the repo's own). On the Roles page, a row opens the role's Edit Role page. Add Role is `AddRolePage.tsx` (rules in `newRole.ts`); Edit Role, which changes the repos a role is in or deletes it, is `EditRolePage.tsx` (rules in `editRole.ts`). How their writes went: `RoleWritesMessage.tsx`. Their URLs: `roleHrefs.ts` (`?repo=` names the Roles tab Add Role was opened from). Their API calls: `rolesApi.ts`. The Users page's Manage Roles modal (`users/ManageRolesButton.tsx`) lists roles with `roleColumns.ts`. | Same as above. `role.ts` owns every role name: building, reading and labelling them. |
| `admin/policies/` | Policies. `policy.ts` says what a policy is: a flow, known by the request it starts with (a role, in one repo or global, asking for an action), one policy per request. `policyFlow.ts` says what a flow is: its kinds of step and what connects to what. The list of policies is `PolicyList.tsx`: on the Policies page and, for those that apply in one repo, on its Manage Access Policies tab, each row opening Edit Policy (`edit/EditPolicyPage.tsx`). A policy is only created for a role in one place, from Set policy beside it in a table of roles (`RolePolicyCell.tsx`). The policy a role comes with: `defaultPolicies.ts`. Their API calls: `policiesApi.ts`, which keeps them in the browser's localStorage until they have a server. `create/` is the Create Policy page (`CreatePolicyPage.tsx`), its flow starting with that role's request, and the editor it shares with Edit Policy (`PolicyEditor.tsx`): a React Flow (`@xyflow/react`) diagram (`PolicyFlowCanvas.tsx`, a `StepNode.tsx` per step), with its state in `usePolicyFlowEditor.ts` and `flowGraph.ts` turning it into the domain flow and back; Add a step beside it (`AddStepPanel.tsx`: a button per kind of step in `StepKindPicker.tsx`, which adds it at once or, for one made by a role, opens its form, `RoleStepForm.tsx`, offering the roles that can act where the request is made (`rolesActingIn` in `roles/role.ts`); what can be added next in `newStep.ts`, the buttons' groups and descriptions in `stepOptions.ts`); and Save (`SavePolicyButton.tsx`). | Same as above. Only `create/` knows React Flow. Each kind of step has one mark and colour, on its card and on the diagram alike: `create/StepMark.tsx`, and the `step-kind-*` classes in `app.css`. |

`routes.tsx` (every page) sits at the top of `src/`, next to `App.tsx`.

## Recipes

### A new page

1. Build it, e.g. `pages/ReportsPage.tsx` (or in a feature folder, as `admin/repos/GitReposPage.tsx` is).
2. Add it to `ROUTES` in `routes.tsx`:
   `route({ path: '/reports', render: () => <ReportsPage /> })`.
   It needs a signed-in user and sits beside the side menu unless you say otherwise (`access: 'public'`,
   `layout: 'none'`). A `:name` segment is a parameter, handed to `render` decoded:
   `route({ path: '/repos/:repoName', render: ({ repoName }) => ... })`. The query string comes second, as
   `URLSearchParams`: `render: (_, query) => <AddRolePage fromRepo={openedFromRepo(query)} />`.
3. To show it in the side menu, add `{ label: 'Reports', href: '/reports' }` to `SITE_NAV` in `layout/navigation.ts`.
   A page under it (`/reports/...`) highlights that link too.

A menu link can carry a badge, e.g. the pending-approvals count on Approvals: add it to `MENU_BADGES` in
`App.tsx`, keyed by the link's href — a component, rendered inside the link.

Link to any page with `href()` from `routing/href.ts`: `href('/repos/:repoName', { repoName })`. It only accepts
paths in `routes.tsx` and insists on their parameters, so a broken link is a compile error. Every page is a
full load, so links are plain `<a href>`.

A placeholder page: `render: () => <ComingSoonPage title="Reports" />`.

### A new tab

Git Repos, Users, Approvals, Roles and Policies are pages of their own, listed in `routes.tsx` and the side menu.
Manage Access is the tabbed page: add a tab to `TABS` in `ManageAccessPage.tsx`; it is given `{ repoName }`.
When a page shows the same thing, put it in one component that both use, in that feature's folder: Roles and
Policies are tabs there as well as pages (`roles/RoleList.tsx`, `policies/PolicyList.tsx`).

The tab, its heading and its URL (`/admin-dashboard/manage-access/<repo>#<id>`) come for free
(`components/SectionTabs.tsx`). A `Badge` (e.g. a count) shows on the tab. For a new tabbed page, use
`<SectionTabs>` the same way.

To link to a tab, use a plain link: `manageAccessHref(repoName, 'roles')` (in `manage-access/manageAccessHref.ts`)
or `href(...) + '#id'`. On the page itself it switches tab in place.

### A searchable list

```tsx
const users = useAdminSearch(searchUsers)          // any (admin, query, page) => Promise<Page<T>>
<SearchBar label="Search users" onSearch={users.search} busy={users.loading} />
<SearchResults search={users} empty={...} action="list users" forbidden={missingRoleMessage('view users', 'view-users')}>
  {items => <DataTable rows={items} rowKey={r => r.id} columns={COLUMNS} actions={row => ...} />}
</SearchResults>
```

`SearchResults` handles loading, paging, errors and the empty message. To add a column, add an entry to the
table's `columns` (`{ header, cell: row => ... }`); for a row button, return it from `actions`. Users have a
ready-made table: `admin/users/UserTable.tsx`, with `extraColumns` for more.

### A toolbar button that opens a form ("Add X")

A form gets a page of its own: put a link styled as a button in the `.toolbar`
(`<a className="btn btn-secondary" href={href('/admin-dashboard/users/new')}>Add User</a>`), and build the page
as `admin/users/AddUserPage.tsx` is: a back link, a heading, and a `<form className="page-form">` with its fields,
its `SubmitButton` and a message saying how it went (`WriteOutcomeMessage` for a TideCloak write), one under another.

### A button that changes something

- After asking first (delete, remove access, ...): `ConfirmWriteButton` (see `admin/users/DeleteUserButton.tsx`).
  It shows the question in a modal, runs the change, and says how it went.
- Straight away: `useAdminAction(fn)` gives `run`, `running` and `state`. Show the result with
  `WriteOutcomeMessage`.

`useAction` (in `hooks/`) is the same without TideCloak, for any async action.

### Calling a server

Always go through the shared client: `useTideCloakAdmin()` for TideCloak's admin API (or `useAdminSearch` /
`useAdminAction`, which pass it in), and `useHttpClient('')` for CommitId.Server. Never call `fetch` directly.
Access tokens are DPoP-bound, and only TideCloak's `fetch`, which the client wraps, can send them; see the top of
`api/httpClient.ts` for why.

Put each endpoint in an `api/` module as a function taking the client first, `(admin, ...) => Promise<...>`, so it
plugs straight into `useAdminSearch` and `useAdminAction`. Meaning specific to a feature (like
`admin/repos/reposApi.ts` searching repos and adding their roles) goes in that feature's `*Api.ts`. Use `encodedPath` for
any id or name in a path.

With TideCloak governance (IGA) on, an admin write may come back as 202: recorded as a change request, applied
later. Return `writeOutcome(await admin.send(...))` (in `api/tidecloak/changeRequests.ts`). `WriteOutcomeMessage`
then says "waiting for approval", with a link to the Approvals page. Reload a list only when the outcome is
`'applied'`: a pending change isn't in it yet.

For a 403, say what the account can't do and which role it needs: `missingRoleMessage('add users', 'manage-users')`.

### Showing a new kind of change on the Approvals page

`admin/approvals/approval.ts` decides which pending change requests the page shows (changes to repo and global
roles, and user accounts) and what each is about. Add the new kind there, and its wording in `approvalText.ts`.

Requests made by one action (a role added to three repos is three requests) show as one row that opens up. To group
a new kind, write an `ApprovalGrouping` (see `groupApprovals.ts`, and `roleGroupings.ts` for an example) and list it
in `groupings.ts`.

## Styles

All styles are in `styles/app.css`, grouped by component, and built only from the tokens in
`styles/tide-tokens.css`.
