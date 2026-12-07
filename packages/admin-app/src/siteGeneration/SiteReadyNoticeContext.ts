import { createContext } from 'react';

// shows the notice of a generated site, once its popup or page is closed
export const SiteReadyNoticeContext = createContext<() => void>(() => {});
