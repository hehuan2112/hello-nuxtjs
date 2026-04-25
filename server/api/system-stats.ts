import os from 'node:os'

export default defineEventHandler(() => {
  const totalMem = os.totalmem()
  const freeMem = os.freemem()
  const usedMem = totalMem - freeMem
  const memUsagePercent = ((usedMem / totalMem) * 100).toFixed(1)

  const cpus = os.cpus()
  const cpuModel = cpus[0]?.model || 'Unknown'
  const cpuCores = cpus.length

  // Calculate CPU load average
  const loadAvg = os.loadavg()

  // Per-core usage (approximate via idle time)
  const cpuUsage = cpus.map((cpu, i) => {
    const total = Object.values(cpu.times).reduce((a, b) => a + b, 0)
    const idle = cpu.times.idle
    return {
      core: i,
      usagePercent: ((1 - idle / total) * 100).toFixed(1),
    }
  })

  function formatBytes(bytes: number): string {
    const units = ['B', 'KB', 'MB', 'GB']
    let i = 0
    let val = bytes
    while (val >= 1024 && i < units.length - 1) {
      val /= 1024
      i++
    }
    return `${val.toFixed(1)} ${units[i]}`
  }

  return {
    memory: {
      total: formatBytes(totalMem),
      used: formatBytes(usedMem),
      free: formatBytes(freeMem),
      usagePercent: Number(memUsagePercent),
    },
    cpu: {
      model: cpuModel,
      cores: cpuCores,
      loadAverage: {
        '1m': loadAvg[0].toFixed(2),
        '5m': loadAvg[1].toFixed(2),
        '15m': loadAvg[2].toFixed(2),
      },
      coresUsage: cpuUsage,
    },
  }
})
