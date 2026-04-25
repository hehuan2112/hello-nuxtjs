<template>
  <div class="dashboard">
    <header class="header">
      <div class="header-content">
        <h1>🖥️ Server Dashboard</h1>
        <div class="header-actions">
          <span class="last-updated" v-if="lastUpdated">
            Last updated: {{ lastUpdated }}
          </span>
          <button class="refresh-btn" @click="fetchAll" :disabled="loading">
            <span v-if="loading" class="spinner"></span>
            <span v-else>⟳</span>
            {{ loading ? 'Refreshing...' : 'Refresh' }}
          </button>
        </div>
      </div>
    </header>

    <div class="grid">
      <!-- Server Info Card -->
      <div class="card">
        <div class="card-header">
          <span class="card-icon">ℹ️</span>
          <h2>Server Info</h2>
        </div>
        <div class="card-body" v-if="serverInfo">
          <div class="info-row">
            <span class="label">Hostname</span>
            <span class="value">{{ serverInfo.hostname }}</span>
          </div>
          <div class="info-row">
            <span class="label">Platform</span>
            <span class="value">{{ serverInfo.platform }} ({{ serverInfo.arch }})</span>
          </div>
          <div class="info-row">
            <span class="label">OS Release</span>
            <span class="value">{{ serverInfo.release }}</span>
          </div>
          <div class="info-row">
            <span class="label">Node.js</span>
            <span class="value">{{ serverInfo.nodeVersion }}</span>
          </div>
          <div class="info-row">
            <span class="label">Process ID</span>
            <span class="value">#{{ serverInfo.pid }}</span>
          </div>
          <div class="info-row">
            <span class="label">Timezone</span>
            <span class="value">{{ serverInfo.timezone }}</span>
          </div>
          <div class="info-row">
            <span class="label">Server Time</span>
            <span class="value highlight">{{ formatTime(serverInfo.serverTime) }}</span>
          </div>
          <div class="info-row">
            <span class="label">Uptime</span>
            <span class="value highlight">{{ serverInfo.uptime }}</span>
          </div>
        </div>
        <div class="card-body skeleton" v-else>
          <div v-for="i in 8" :key="i" class="skeleton-row"></div>
        </div>
      </div>

      <!-- Memory Card -->
      <div class="card">
        <div class="card-header">
          <span class="card-icon">🧠</span>
          <h2>Memory</h2>
        </div>
        <div class="card-body" v-if="systemStats">
          <div class="metric-big">
            <div class="metric-value">{{ systemStats.memory.usagePercent }}%</div>
            <div class="metric-label">Used</div>
          </div>
          <div class="progress-bar-container">
            <div
              class="progress-bar"
              :style="{ width: systemStats.memory.usagePercent + '%' }"
              :class="getBarClass(systemStats.memory.usagePercent)"
            ></div>
          </div>
          <div class="memory-details">
            <div class="info-row">
              <span class="label">Used</span>
              <span class="value">{{ systemStats.memory.used }}</span>
            </div>
            <div class="info-row">
              <span class="label">Free</span>
              <span class="value">{{ systemStats.memory.free }}</span>
            </div>
            <div class="info-row">
              <span class="label">Total</span>
              <span class="value">{{ systemStats.memory.total }}</span>
            </div>
          </div>
        </div>
        <div class="card-body skeleton" v-else>
          <div v-for="i in 4" :key="i" class="skeleton-row"></div>
        </div>
      </div>

      <!-- CPU Card -->
      <div class="card">
        <div class="card-header">
          <span class="card-icon">⚡</span>
          <h2>CPU</h2>
        </div>
        <div class="card-body" v-if="systemStats">
          <div class="cpu-model">{{ systemStats.cpu.model }}</div>
          <div class="info-row">
            <span class="label">Cores</span>
            <span class="value">{{ systemStats.cpu.cores }}</span>
          </div>
          <div class="load-section">
            <span class="label">Load Average</span>
            <div class="load-values">
              <span class="load-pill">1m: {{ systemStats.cpu.loadAverage['1m'] }}</span>
              <span class="load-pill">5m: {{ systemStats.cpu.loadAverage['5m'] }}</span>
              <span class="load-pill">15m: {{ systemStats.cpu.loadAverage['15m'] }}</span>
            </div>
          </div>
          <div class="core-bars">
            <div
              v-for="core in systemStats.cpu.coresUsage.slice(0, 8)"
              :key="core.core"
              class="core-bar-item"
            >
              <span class="core-label">Core {{ core.core }}</span>
              <div class="core-bar-container">
                <div
                  class="core-bar"
                  :style="{ width: core.usagePercent + '%' }"
                  :class="getBarClass(Number(core.usagePercent))"
                ></div>
              </div>
              <span class="core-value">{{ core.usagePercent }}%</span>
            </div>
          </div>
        </div>
        <div class="card-body skeleton" v-else>
          <div v-for="i in 6" :key="i" class="skeleton-row"></div>
        </div>
      </div>

      <!-- Request Stats Card -->
      <div class="card">
        <div class="card-header">
          <span class="card-icon">📊</span>
          <h2>Request Stats</h2>
        </div>
        <div class="card-body" v-if="requestStats">
          <div class="metric-big">
            <div class="metric-value">{{ requestStats.totalRequests }}</div>
            <div class="metric-label">Total Requests</div>
          </div>
          <div class="info-row">
            <span class="label">API Uptime</span>
            <span class="value highlight">{{ requestStats.uptimeFormatted }}</span>
          </div>
          <div class="info-row">
            <span class="label">Avg Req/min</span>
            <span class="value">{{ requestStats.averageRequestsPerMinute }}</span>
          </div>
        </div>
        <div class="card-body skeleton" v-else>
          <div v-for="i in 3" :key="i" class="skeleton-row"></div>
        </div>
      </div>
    </div>

    <footer class="footer">
      <p>Built with Nuxt {{ nuxtVersion }} · Data refreshes automatically every 10s</p>
    </footer>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'

const nuxtVersion = '3.x'

const loading = ref(false)
const lastUpdated = ref('')
const serverInfo = ref(null)
const systemStats = ref(null)
const requestStats = ref(null)

async function fetchAll() {
  loading.value = true
  try {
    const [info, stats, reqStats] = await Promise.all([
      $fetch('/api/server-info'),
      $fetch('/api/system-stats'),
      $fetch('/api/request-stats'),
    ])
    serverInfo.value = info
    systemStats.value = stats
    requestStats.value = reqStats
    lastUpdated.value = new Date().toLocaleTimeString()
  } catch (e) {
    console.error('Failed to fetch data', e)
  } finally {
    loading.value = false
  }
}

function formatTime(iso) {
  return new Date(iso).toLocaleString()
}

function getBarClass(percent) {
  if (percent > 80) return 'bar-critical'
  if (percent > 50) return 'bar-warning'
  return 'bar-ok'
}

// Fetch on mount & auto-refresh every 10s
onMounted(() => {
  fetchAll()
  setInterval(fetchAll, 10000)
})
</script>

<style>
:root {
  --bg: #0f1117;
  --card-bg: #1a1d27;
  --card-border: #2a2d3a;
  --text: #e1e4ea;
  --text-muted: #8b8fa3;
  --accent: #6366f1;
  --accent-glow: rgba(99, 102, 241, 0.3);
  --green: #22c55e;
  --yellow: #eab308;
  --red: #ef4444;
  --radius: 12px;
}

* {
  margin: 0;
  padding: 0;
  box-sizing: border-box;
}

body {
  font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', system-ui, sans-serif;
  background: var(--bg);
  color: var(--text);
  min-height: 100vh;
}

.dashboard {
  max-width: 1200px;
  margin: 0 auto;
  padding: 24px;
}

/* Header */
.header {
  margin-bottom: 32px;
}

.header-content {
  display: flex;
  justify-content: space-between;
  align-items: center;
  flex-wrap: wrap;
  gap: 16px;
}

.header h1 {
  font-size: 28px;
  font-weight: 700;
  background: linear-gradient(135deg, #6366f1, #a855f7);
  -webkit-background-clip: text;
  -webkit-text-fill-color: transparent;
  background-clip: text;
}

.header-actions {
  display: flex;
  align-items: center;
  gap: 16px;
}

.last-updated {
  font-size: 13px;
  color: var(--text-muted);
}

.refresh-btn {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 8px 20px;
  border: 1px solid var(--card-border);
  border-radius: 8px;
  background: var(--card-bg);
  color: var(--text);
  font-size: 14px;
  cursor: pointer;
  transition: all 0.2s;
}

.refresh-btn:hover:not(:disabled) {
  border-color: var(--accent);
  background: rgba(99, 102, 241, 0.1);
}

.refresh-btn:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}

.spinner {
  display: inline-block;
  width: 14px;
  height: 14px;
  border: 2px solid var(--text-muted);
  border-top-color: var(--accent);
  border-radius: 50%;
  animation: spin 0.6s linear infinite;
}

@keyframes spin {
  to { transform: rotate(360deg); }
}

/* Grid */
.grid {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 20px;
}

@media (max-width: 900px) {
  .grid {
    grid-template-columns: 1fr;
  }
}

/* Card */
.card {
  background: var(--card-bg);
  border: 1px solid var(--card-border);
  border-radius: var(--radius);
  overflow: hidden;
  transition: border-color 0.2s;
}

.card:hover {
  border-color: rgba(99, 102, 241, 0.4);
}

.card-header {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 16px 20px;
  border-bottom: 1px solid var(--card-border);
}

.card-icon {
  font-size: 20px;
}

.card-header h2 {
  font-size: 16px;
  font-weight: 600;
}

.card-body {
  padding: 20px;
}

/* Info Rows */
.info-row {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 8px 0;
  border-bottom: 1px solid rgba(42, 45, 58, 0.5);
}

.info-row:last-child {
  border-bottom: none;
}

.label {
  color: var(--text-muted);
  font-size: 13px;
}

.value {
  font-size: 13px;
  font-weight: 500;
  font-family: 'SF Mono', 'Fira Code', monospace;
}

.value.highlight {
  color: var(--accent);
}

/* Memory */
.metric-big {
  text-align: center;
  margin-bottom: 16px;
}

.metric-value {
  font-size: 48px;
  font-weight: 800;
  background: linear-gradient(135deg, #6366f1, #a855f7);
  -webkit-background-clip: text;
  -webkit-text-fill-color: transparent;
  background-clip: text;
}

.metric-label {
  font-size: 13px;
  color: var(--text-muted);
  margin-top: 4px;
}

.progress-bar-container {
  height: 8px;
  background: rgba(42, 45, 58, 0.8);
  border-radius: 4px;
  overflow: hidden;
  margin-bottom: 16px;
}

.progress-bar {
  height: 100%;
  border-radius: 4px;
  transition: width 0.5s ease;
}

.bar-ok { background: var(--green); }
.bar-warning { background: var(--yellow); }
.bar-critical { background: var(--red); }

.memory-details {
  margin-top: 12px;
}

/* CPU */
.cpu-model {
  font-size: 12px;
  color: var(--text-muted);
  margin-bottom: 12px;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.load-section {
  margin: 12px 0;
}

.load-values {
  display: flex;
  gap: 8px;
  margin-top: 8px;
}

.load-pill {
  padding: 4px 10px;
  border-radius: 6px;
  background: rgba(99, 102, 241, 0.1);
  border: 1px solid rgba(99, 102, 241, 0.2);
  font-size: 12px;
  font-family: 'SF Mono', 'Fira Code', monospace;
}

.core-bars {
  margin-top: 16px;
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.core-bar-item {
  display: grid;
  grid-template-columns: 60px 1fr 45px;
  align-items: center;
  gap: 8px;
}

.core-label {
  font-size: 11px;
  color: var(--text-muted);
  font-family: 'SF Mono', 'Fira Code', monospace;
}

.core-bar-container {
  height: 6px;
  background: rgba(42, 45, 58, 0.8);
  border-radius: 3px;
  overflow: hidden;
}

.core-bar {
  height: 100%;
  border-radius: 3px;
  transition: width 0.5s ease;
}

.core-value {
  font-size: 11px;
  font-family: 'SF Mono', 'Fira Code', monospace;
  text-align: right;
  color: var(--text-muted);
}

/* Skeleton Loading */
.skeleton-row {
  height: 20px;
  margin-bottom: 12px;
  border-radius: 4px;
  background: linear-gradient(90deg, var(--card-border) 25%, rgba(42, 45, 58, 0.4) 50%, var(--card-border) 75%);
  background-size: 200% 100%;
  animation: shimmer 1.5s ease-in-out infinite;
}

@keyframes shimmer {
  0% { background-position: 200% 0; }
  100% { background-position: -200% 0; }
}

/* Footer */
.footer {
  text-align: center;
  margin-top: 40px;
  color: var(--text-muted);
  font-size: 13px;
}
</style>
