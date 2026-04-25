// Simple in-memory request counter
let requestCount = 0
const startTime = Date.now()

export default defineEventHandler(() => {
  requestCount++

  const uptimeMs = Date.now() - startTime

  return {
    totalRequests: requestCount,
    uptimeMs,
    uptimeFormatted: formatDuration(uptimeMs),
    averageRequestsPerMinute: calcAvgPerMin(requestCount, uptimeMs),
  }
})

function formatDuration(ms: number): string {
  const seconds = Math.floor(ms / 1000)
  const minutes = Math.floor(seconds / 60)
  const hours = Math.floor(minutes / 60)
  const days = Math.floor(hours / 24)
  return `${days}d ${hours % 24}h ${minutes % 60}m ${seconds % 60}s`
}

function calcAvgPerMin(count: number, uptimeMs: number): string {
  if (uptimeMs < 1000) return '0.0'
  return ((count / uptimeMs) * 60000).toFixed(1)
}
