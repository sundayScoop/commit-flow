# How the UI code is organised

Each layer depends only on the layers above it in this list.

| Folder | What goes there | Rule |
| --- | --- | --- |
| `api/` | The HTTP client, paging types, and one module per server resource (`api/tidecloak/users.ts`, `roles.ts`, ...; CommitFlow.Server's in `api/commitflow/`). | No React except hooks. Functions take the client as their first argument. |
| `hooks/` | Reusable state logic with no markup: `usePagedSearch`, `useLoad`, `useAction`, `useForm`, `usePolling`, `useLocationHash`, `useOutsidePress`. | No feature-specific code. |
| `components/` | Reusable UI: `SectionTabs`, `Tabs`, `DataTable`, `TextField`, `CheckboxField`, `SelectField`, `RadioCards`, `MultiSelectField`, `RadioListField`, `ConfirmModal`, `SubmitButton`, `SearchBar`, `SearchResults`, `Modal`, ... | Knows nothing about repos, users or TideCloak. |
| `routing/` | Matching the URL to a page (`Router.tsx`, `route.ts`) and `href()` for links. | Generic: the pages are listed in `routes.tsx`, and `App.tsx` hands the router the side menu. `href()` reads only the type of `routes.tsx`, to check links. |
| `layout/` | The frame around signed-in pages: the side menu (`SiteLayout.tsx`) and its links (`navigation.ts`). A link can carry a badge: they are wired in `App.tsx` (`MENU_BADGES`), so the menu stays free of features. | |
| `pages/` | Pages that belong to no feature: landing, login, home, "coming soon", not found. | |
| `setup/` | First-time setup. `SetupGate.tsx` wraps the whole app: until CommitFlow.Server says setup is done, every page leads to `/setup`. One component per step; the server decides which is next (`Setup/SetupService.cs`). | TideCloak has no config until the last step, so only `ApproveServerStep.tsx` may use it. |
| `admin/shared/` | What every admin screen uses: `useAdminSearch`, `useAdminLoad` and `useAdminAction` for TideCloak, `useServerSearch` and `useServerLoad` for CommitFlow.Server, `WriteOutcomeMessage`, `ConfirmWriteButton`, `missingRoleMessage`, the "Go to Approvals" link. | |
| `admin/<section>/` | One folder per admin screen: a page of its own — Git Repos (`repos/GitReposPage.tsx`), Users (`users/UsersPage.tsx`), Approvals (`approvals/ApprovalsPage.tsx`), Trigger Flows (`trigger-flows/TriggerFlowsPage.tsx`) — or Manage Access (`manage-access/`): its domain rules, its API calls, and its views. | Rules (validation, naming) in plain `.ts` files, apart from the views. |
| `admin/manage-access/` | The Manage Access page: the page's tabs in `ManageAccessPage.tsx`. Its Roles and Trigger Flows tabs are the lists from `roles/` and `trigger-flows/`; a tab only this page has would get a folder here. | Same as above. |
| `admin/roles/` | Roles, within one repo or global: see [Roles](#roles). | Same as above. `role.ts` owns every role name: building, reading and labelling them. |
| `admin/trigger-flows/` | Trigger Flows, and the editor they are drawn in: see [Trigger Flows](#trigger-flows). | Same as above. Only `create/` knows React Flow. |

`routes.tsx` (every page) sits at the top of `src/`, next to `App.tsx`.

## Roles

A role applies within one repo (realm role `repo::<repo>::<role>`) or globally, in every repo (`g-repo::<role>`). Its
realm roles share a GUID, kept at the end of their descriptions (`<<GUID>>`); a realm role without one isn't a role here.

| File in `admin/roles/` | What it does |
| --- | --- |
| `role.ts` | What a role is: its realm role names, its GUID, and `groupRoles`, which puts one role's realm roles together. |
| `rolesApi.ts` | Finding, creating and deleting roles. |
| `roleHrefs.ts` | The pages' URLs. `?repo=` names the Roles tab Add Role was opened from. |
| `RepoRoleList.tsx` | A repo's Manage Access Roles tab: its own roles, with their trigger flows. |
| `RoleSearch.tsx` | Finds roles in a modal, with a button for each: used by Manage Roles on the Users page and by Connect Roles. |
| `AddRolePage.tsx`, `newRole.ts` | The Add Role page, and its rules. |
| `EditRolePage.tsx`, `editRole.ts` | The Edit Role page, which changes the repos a role is in or deletes it, and its rules. |
| `RoleWritesMessage.tsx` | How creating or deleting roles went. |
| `RolesBackLink.tsx` | The link back to a repo's Roles tab or the Users page, above the heading of the role pages. |
| `roleColumns.ts` | Columns for tables of roles, here and in the Users page's Manage Roles modal. |

## Trigger Flows

A trigger flow says what has to happen before an action (signing a git commit or a release tag) is carried
out. It has a name, given when it is first saved, a flow made of steps, and the roles connected to it. The server keeps
the flow and the roles as one JSON document (`FlowData` in `triggerFlowsApi.ts`), which `PolicyFlow.cs` in CommitFlow.Core
reads to make the Tide policy: change the two together.

There are two ways to create one:

- **For a role**, from Create Trigger Flow beside it in a table of roles. The role is in the request step, and is the
  one role connected.
- **With no role yet**, from Create Flow on the Trigger Flows page, or on a repo's Trigger Flows tab, where Connect Roles
  finds only that repo's own roles (`?repo=`). Roles are connected with Connect Roles, and are only
  in `triggerRoles`, not in the request step.

The Trigger Flows page lists every one. The tables of roles and a repo's Trigger Flows tab go by the request step, so
they show only those created for a role.

| File in `admin/trigger-flows/` | What it does |
| --- | --- |
| `triggerFlow.ts` | What a trigger flow is, and finding the one for a request. |
| `flow.ts` | What a flow is: its kinds of step, what connects to what, and what a complete flow needs. |
| `triggerFlowsApi.ts` | Finding and saving trigger flows, which are in CommitFlow.Server's database. |
| `defaultTriggerFlows.ts` | The trigger flows some roles come with. |
| `triggerFlowHrefs.ts` | The pages' URLs. |
| `RoleTriggerFlowCell.tsx`, `roleTriggerFlowColumns.tsx` | A role's trigger flows, in a table of roles. |
| `RoleTriggerFlowsSection.tsx` | A role's trigger flows, on its Edit Role page. |
| `TriggerFlowsPage.tsx`, `ConnectedRolesCell.tsx` | The Trigger Flows page: every trigger flow, and the roles each is connected to. |
| `TriggerFlowsBackLink.tsx` | The link back to it, above the heading of the trigger flow pages. |
| `TriggerFlowList.tsx` | A repo's Trigger Flows tab. |
| `create/CreateTriggerFlowPage.tsx`, `edit/EditTriggerFlowPage.tsx` | The two pages. Each works out the flow to start with, and shows it in `create/TriggerFlowEditorPage.tsx`. |

The editor, in `admin/trigger-flows/create/`, draws the flow with React Flow (`@xyflow/react`):

| File | What it does |
| --- | --- |
| `TriggerFlowEditorPage.tsx` | Puts the parts together: the heading with Connect Roles and Save, Add a step, and the diagram. |
| `useFlowEditor.ts` | The state of the flow being drawn. |
| `flowGraph.ts` | Turns the domain flow into React Flow's nodes and edges, and back; places the steps. |
| `FlowCanvas.tsx`, `StepNode.tsx` | The diagram, and one step in it. |
| `RequestActionField.tsx` | The request step's dropdown of actions, while it has no role connected. |
| `FlowContextMenu.tsx` | The right-click menu of a step or an arrow. |
| `AddStepPanel.tsx` | Add a step: the buttons (`StepKindPicker.tsx`), or the form of a step made by a role (`RoleStepForm.tsx`). |
| `PendingPanel.tsx` | Shown instead of Add a step for a pending trigger flow, which can't be changed. |
| `newStep.ts`, `stepOptions.ts` | Which kinds of step can be added next, and how the buttons group and describe them. |
| `StepMark.tsx`, `StepSummary.tsx` | A kind of step's icon and card, the same wherever the kind is shown. |
| `ConnectRolesButton.tsx` | Connect Roles, and its modal. |
| `SaveTriggerFlowButton.tsx`, `NameTriggerFlowModal.tsx` | Save, which asks for a new trigger flow's name, and what stops the flow being saved. |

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

Git Repos, Users, Approvals and Trigger Flows are pages of their own, listed in `routes.tsx` and the side menu.
Manage Access is the tabbed page: add a tab to `TABS` in `ManageAccessPage.tsx`; it is given `{ repoName }`.
When a page shows the same thing, put it in one component that both use, in that feature's folder.

The tab, its heading and its URL (`/admin-dashboard/manage-access/<repo>#<id>`) come for free
(`components/SectionTabs.tsx`). A `Badge` (e.g. a count) shows on the tab. For a new tabbed page, use
`<SectionTabs>` the same way.

To link to a tab, use a plain link: `manageAccessHref(repoName, 'roles')` (in `manage-access/manageAccessHref.ts`)
or `href(...) + '#id'`. On the page itself it switches tab in place.

### A searchable list

```tsx
const users = useAdminSearch(searchUsers)          // any (admin, query, page) => Promise<Page<T>>
// or, from CommitFlow.Server: useServerSearch(searchTriggerFlows)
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

### A new kind of step in a trigger flow

1. In `admin/trigger-flows/flow.ts`, add it to `STEP_KIND_IDS` and `Step`. The compiler then points out everything else
   each kind needs: its label and what it connects to there, its size in the diagram (`STEP_SIZES` in
   `create/flowGraph.ts`), and its icon (`STEP_ICONS` in `create/StepMark.tsx`).
2. It can't point out these: list the kind in a group in `create/stepOptions.ts`, for its button in Add a step, and give
   it a colour in `styles/app.css` (`.step-kind-<kind>`).
3. If it can't always be added, say when it can in `canAdd` (`create/newStep.ts`).

### An icon

`<LineIcon name="plus" />`. The icons are listed in `components/LineIcon.tsx`; to add one, add its path there.

### Calling a server

Always go through the shared client: `useTideCloakAdmin()` for TideCloak's admin API (or `useAdminSearch` /
`useAdminAction`, which pass it in), and `useHttpClient('')` for CommitFlow.Server (or `useServerSearch` /
`useServerLoad`). Never call `fetch` directly
(`api/commitflow/setup.ts` is the exception, as setup runs before anyone can sign in).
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
