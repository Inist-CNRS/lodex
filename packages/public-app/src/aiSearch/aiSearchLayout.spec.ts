import { BESIDE_DISCUSSION_QUERY } from './aiSearchLayout';

describe('aiSearchLayout', () => {
    it('puts the resources panel beside the discussion only when the column of the discussions fits too', () => {
        // 720 (discussion) + 280 (discussions) + 360 (resources)
        expect(BESIDE_DISCUSSION_QUERY).toBe('(min-width: 1360px)');
    });
});
