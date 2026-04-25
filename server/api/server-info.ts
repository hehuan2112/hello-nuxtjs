import os from 'node:os'

export default defineEventHandler(() => {
  const uptimeSeconds = os.uptime()
  const days = Math.floor(uptimeSeconds / 86400)
  const hours = Math.floor((uptimeSeconds % 86400) / 3600)
  const minutes = Math.floor((uptimeSeconds % 3600) / 60)

  return {
    hostname: os.hostname(),
    platform: os.platform(),
    arch: os.arch(),
    release: os.release(),
    uptime: `${days}d ${hours}h ${minutes}m`,
    uptimeSeconds,
    nodeVersion: process.version,
    pid: process.pid,
    timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
    serverTime: new Date().toISOString(),
  }
})
