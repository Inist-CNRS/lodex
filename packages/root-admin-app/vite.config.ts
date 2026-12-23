import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';
import { resolve } from 'path';
import { visualizer } from 'rollup-plugin-visualizer';
import config from 'config';

import translations from '../api/src/services/translations';
import { restartOnTranslationsChange } from '../restartOnTranslationsChange';

const loaders = config.get('scripts.loaders');
const port = 8081;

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
                    'root-admin': resolve(__dirname, 'src/index.ts'),
                },
                output: {
                    entryFileNames: '[name]/index.js',
                    // hashed files under chunks/ are served with an immutable cache (see api/src/controller/static.ts)
                    chunkFileNames: 'chunks/root-admin-[name]-[hash].js',
                    assetFileNames: ({ name }) =>
                        name === 'root-admin.css'
                            ? 'css/[name].[ext]'
                            : 'chunks/root-admin-[name]-[hash][extname]',
                    manualChunks: undefined,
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
                '/root-admin': {
                    target: `http://localhost:${port}`,
                    rewrite: (path) => path.replace(/^\/root-admin/, '/src'),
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
                '@mui/material',
                '@mui/icons-material',
            ],
            exclude: [],
        },

        publicDir: resolve(__dirname, '../../src/app/custom/assets/'),
    };
});
