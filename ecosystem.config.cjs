module.exports = {
  apps: [
    {
      name: "api",
      script: "dist/server.js",
      cwd: "/var/www/openschools/apps/api",
      exec_mode: "fork",
      instances: 1,
      autorestart: true,
      watch: false,
      // V8 heap cap: Node throws a catchable OOM error before PM2 kills it silently.
      // max_memory_restart must be above node_args limit (process RSS > V8 heap).
      node_args: "--max-old-space-size=768",
      max_memory_restart: "950M",
      env: {
        NODE_ENV: "production",
        PORT: "5001",
      },
    },
    {
      name: "web",
      script: "node_modules/next/dist/bin/next",
      args: "start",
      cwd: "/var/www/openschools/apps/web",
      exec_mode: "fork",
      instances: 1,
      autorestart: true,
      watch: false,
      max_memory_restart: "600M",
      env: {
        NODE_ENV: "production",
        PORT: "3000",
      },
    },
  ],
};
