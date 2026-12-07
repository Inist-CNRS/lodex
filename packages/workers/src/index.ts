import config from 'config';
process.env.DEBUG = config.get('ezs.verbose');

// @ts-expect-error TS(2792): Cannot find module '@ezs/core'. Did you mean to se... Remove this comment to see the full error message
import ezs from '@ezs/core';
// @ts-expect-error TS(2792): Cannot find module '@ezs/basics'. Did you mean to ... Remove this comment to see the full error message
import Basics from '@ezs/basics';
// @ts-expect-error TS(2792): Cannot find module '@ezs/analytics'. Did you mean ... Remove this comment to see the full error message
import Analytics from '@ezs/analytics';
import Lodex from '@ezs/lodex';
// @ts-expect-error TS(2792): Cannot find module '@ezs/conditor'. Did you mean t... Remove this comment to see the full error message
import Conditor from '@ezs/conditor';
// @ts-expect-error TS(2792): Cannot find module '@ezs/istex'. Did you mean to s... Remove this comment to see the full error message
import Istex from '@ezs/istex';
// @ts-expect-error TS(2792): Cannot find module '@ezs/storage'. Did you mean to... Remove this comment to see the full error message
import Storage from '@ezs/storage';

// @ts-expect-error TS(7017): Element implicitly has an 'any' type because type 'typeof globalThis' has no index signature.
global.MongoOptions = config.get('mongo.options');
ezs.settings.feed.timeout = config.get('ezs.timeout');
ezs.settings.cacheEnable = config.get('ezs.cacheEnable');
ezs.settings.cacheDelay = config.get('ezs.cacheDelay');
// the ezs cache was created on import with EZS_CACHE_DELAY (1 hour by
// default): the setting above does not reach it
ezs.getCache().maxAge = Number(config.get('ezs.cacheDelay')) * 1000;
// ezs adds the folder of each script it reads to the paths where it looks for
// its plugins, even when it is already there: the scripts read on import add
// about a hundred, and each plugin lookup tries every one of them (10 s)
const ezsPaths: string[] = ezs.getPath();
ezsPaths.splice(0, ezsPaths.length, ...new Set(ezsPaths));
const addEzsPath = ezs.addPath;
ezs.addPath = (path: string) => {
    if (!ezsPaths.includes(path)) {
        addEzsPath(path);
    }
};
ezs.settings.mainStatement = config.get('ezs.mainStatement.workers');
ezs.settings.encoding = config.get('ezs.encoding');
ezs.use(Basics);
ezs.use(Analytics);
ezs.use(Lodex);
ezs.use(Conditor);
ezs.use(Istex);
ezs.use(Storage);

ezs.createCluster(31976, import.meta.dirname);
