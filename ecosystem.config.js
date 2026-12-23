module.exports = {
    apps: [
        {
            name: 'lodex',
            // compiled by `npm run build` (packages/api/build.mjs)
            script: './dist/index.js',
            interpreter: 'node',
            // On a fatal error (OOM included), a small diagnostic report goes to the same
            // folder as the CPU lag profiles. To also get a heap snapshot before an OOM
            // (as big as the heap, never cleaned up), set temporarily
            // NODE_OPTIONS=--heapsnapshot-near-heap-limit=1 on the container.
            interpreter_args: `--enable-source-maps --max-http-header-size=32768 --report-on-fatalerror --diagnostic-dir=${require('os').tmpdir()}`,
            exec_mode: 'cluster',
            // https://pm2.io/docs/runtime/reference/ecosystem-file/
            // Number of instances to be started in cluster mode, default : 1
            // one for the worker, one for redis
            instances: -2,
            cwd: './packages/api',
            wait_ready: true,
            listen_timeout: 10000,
            env: {
                NODE_CONFIG_DIR: '../../config',
            },
            err_file: '/dev/null',
            out_file: '/dev/null',
        },
        {
            name: 'worker',
            script: './src/index.ts',
            cwd: './packages/workers',
            interpreter: 'node',
            exec_mode: 'fork',
            instances: 1,
            env: {
                NODE_CONFIG_DIR: '../../config',
            },
            err_file: '/dev/null',
            out_file: '/dev/null',
        },
        {
            name: 'redis',
            script: 'redis-server',
            exec_mode: 'fork',
            instances: 1,
            err_file: '/dev/null',
            out_file: '/dev/null',
        },
    ],
};
