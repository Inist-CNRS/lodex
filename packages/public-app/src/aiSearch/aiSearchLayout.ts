// the public menu is fixed at the bottom of the page (NavBar)
export const NAV_BAR_HEIGHT = 80;

// the discussion
export const COLUMN_WIDTH = 720;

// the side panel of the cited resources
export const RESOURCES_PANEL_WIDTH = 360;

// a screen wide enough for the panel beside the discussion, not over it
export const BESIDE_DISCUSSION_QUERY = `(min-width: ${COLUMN_WIDTH + RESOURCES_PANEL_WIDTH}px)`;

// the column of the discussions, on the left
export const DISCUSSIONS_NAV_WIDTH = 280;

// a screen wide enough for the column of the discussions beside the discussion
export const NAV_BESIDE_DISCUSSION_QUERY = `(min-width: ${COLUMN_WIDTH + DISCUSSIONS_NAV_WIDTH}px)`;

// narrower: the discussions are in a drawer, opened by a button fixed at the
// top of the page, which keeps this height free for it
export const DRAWER_BUTTON_AREA_HEIGHT = 56;
