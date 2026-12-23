import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';
import { resolve } from 'path';
import { visualizer } from 'rollup-plugin-visualizer';
import config from 'config';

import translations from '../api/src/services/translations';
import { restartOnTranslationsChange } from '../restartOnTranslationsChange';

const loaders = config.get('scripts.loaders');
const port = 8083;

export default defineConfig(({ mode }) => {
    const isDevelopment = mode === 'development';

    return {
        build: {
            outDir: 'build',
            emptyOutDir: true,
            sourcemap: isDevelopment,
            target: ['chrome107', 'edge107', 'firefox104', 'safari16'],
            rollupOptions: {
                input: {
                    public: resolve(__dirname, 'src/index.ts'),
                    embeddedIstexSummary: resolve(
                        __dirname,
                        'src/embeddedIstexSummary/index.tsx',
                    ),
                },
                output: {
                    entryFileNames: (chunkInfo) => {
                        if (chunkInfo.name === 'public') {
                            return 'public/index.js';
                        }
                        if (chunkInfo.name === 'embeddedIstexSummary') {
                            // we need to keep same path as on ezmaster
                            return 'embeddedIstexSummary.js';
                        }
                        return 'front-[name]/index.js';
                    },
                    // hashed files under chunks/ are served with an immutable cache (see api/src/controller/static.ts)
                    chunkFileNames: 'chunks/front-[name]-[hash].js',
                    assetFileNames: ({ name }) =>
                        name === 'public.css'
                            ? 'css/front-[name].[ext]'
                            : 'chunks/front-[name]-[hash][extname]',
                },
                plugins: [
                    !process.env.CI &&
                        visualizer({
                            filename: resolve(__dirname, 'stats.html'),
                        }),
                ],
            },
        },

        server: {
            port: port,
            host: '0.0.0.0',
            hmr: {
                overlay: false,
            },
            proxy: {
                '/public': {
                    target: `http://localhost:${port}`,
                    rewrite: (path) => path.replace(/^\/public/, '/src'),
                },
            },
        },

        plugins: [
            restartOnTranslationsChange(),
            react({
                jsxRuntime: 'automatic',
                include: ['**/*.js', '**/*.jsx', '**/*.ts', '**/*.tsx'],
            }),
        ],

        define: {
            __DEBUG__: false,
            __EN__: JSON.stringify(translations.getByLanguage('english')),
            __FR__: JSON.stringify(translations.getByLanguage('french')),
            LOADERS: JSON.stringify(loaders),
            'process.env.NODE_ENV': JSON.stringify(mode),
            __VITE_PORT__: JSON.stringify(isDevelopment ? String(port) : null),
        },

        css: {
            modules: {
                localsConvention: 'camelCase',
            },
        },

        optimizeDeps: {
            include: [
                'react',
                'react-dom',
                'lodash',
                'leaflet',
                '@changey/react-leaflet-markercluster',
                '@mui/material',
                '@mui/icons-material',
            ],
            exclude: [],
        },

        publicDir: resolve(__dirname, '../../src/app/custom/assets/'),
    };
});
