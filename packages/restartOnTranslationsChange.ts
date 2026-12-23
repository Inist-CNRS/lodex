import { resolve } from 'path';
import type { Plugin } from 'vite';

const TRANSLATIONS_FILE = resolve(
    __dirname,
    '../src/app/custom/translations.tsv',
);

// The translations are inlined in the apps when Vite starts (define): restart
// the dev server when they change, or a new key shows as is until a manual
// restart, after a git pull for instance
export const restartOnTranslationsChange = (): Plugin => ({
    name: 'restart-on-translations-change',
    apply: 'serve',
    configureServer(server) {
        server.watcher.add(TRANSLATIONS_FILE);
        server.watcher.on('change', (file) => {
            if (resolve(file) === TRANSLATIONS_FILE) {
                server.config.logger.info('translations changed: restarting');
                server.restart();
            }
        });
    },
});
