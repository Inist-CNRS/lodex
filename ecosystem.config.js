module.exports = {
    apps: [
        {
            name: 'lodex',
            script: './src',
            interpreter: 'node',
            interpreter_args: '--import tsx --max-http-header-size=32768',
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
            script: './src',
            cwd: './packages/workers',
            interpreter: 'node',
            interpreter_args: '--import tsx',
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
