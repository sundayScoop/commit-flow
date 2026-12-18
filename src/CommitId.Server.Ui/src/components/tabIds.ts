// Element ids of a Tabs item's button and panel, shared so a page can reach them (e.g. focus a tab).

/** The id of the tab button for item `id`. */
export const tabId = (id: string) => `tab-${id}`

/** The id of the panel for item `id`. */
export const panelId = (id: string) => `panel-${id}`
