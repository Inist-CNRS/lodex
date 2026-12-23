// The class of a button showing an icon alone, e.g. the bin. A class rather
// than a selector on its content: the DOM of the tests does not know them all
export const ICON_ONLY_BUTTON_CLASS = 'icon-only-button';

// The buttons of the bar at the top of a page, as large as the Add button of
// the lists (a medium button), even those also used small elsewhere
export const topBarActionsSx = {
    '& .MuiButton-root': {
        minHeight: 36,
        fontSize: 14,
    },
    // the padding of a medium button, but for an icon alone (the bin)
    [`& .MuiButton-sizeSmall:not(.${ICON_ONLY_BUTTON_CLASS})`]: {
        px: 2,
    },
    [`& .MuiButton-sizeSmall.MuiButton-outlined:not(.${ICON_ONLY_BUTTON_CLASS})`]:
        { px: '15px' },
    '& .MuiButton-startIcon > :first-of-type': { fontSize: 20 },
    '& .MuiButton-root > .MuiSvgIcon-root': { fontSize: 20 },
};
