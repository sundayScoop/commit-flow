// Element ids of a tab and its panel, shared so a page can reach them.

/** The id of the tab button for item `id`. */
export const tabId = (id: string) => `tab-${id}`

/** The id of the panel for item `id`. */
export const panelId = (id: string) => `panel-${id}`
