// The buttons of the bar at the top of a page, as large as the Add button of
// the lists (a medium button), even those also used small elsewhere
export const topBarActionsSx = {
    '& .MuiButton-root': {
        minHeight: 36,
        fontSize: 14,
    },
    // the padding of a medium button, but for an icon alone (the bin)
    '& .MuiButton-sizeSmall:not(:has(> .MuiSvgIcon-root:only-child))': {
        px: 2,
    },
    '& .MuiButton-sizeSmall.MuiButton-outlined:not(:has(> .MuiSvgIcon-root:only-child))':
        { px: '15px' },
    '& .MuiButton-startIcon > :first-of-type': { fontSize: 20 },
    '& .MuiButton-root > .MuiSvgIcon-root': { fontSize: 20 },
};
