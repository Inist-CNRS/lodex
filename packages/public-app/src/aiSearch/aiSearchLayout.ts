// the public menu is fixed at the bottom of the page (NavBar)
export const NAV_BAR_HEIGHT = 80;

// the discussion
export const COLUMN_WIDTH = 720;

// the side panel of the cited resources
export const RESOURCES_PANEL_WIDTH = 360;

// a screen wide enough for the panel beside the discussion, not over it
export const BESIDE_DISCUSSION_QUERY = `(min-width: ${COLUMN_WIDTH + RESOURCES_PANEL_WIDTH}px)`;
