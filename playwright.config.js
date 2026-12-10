import { defineConfig, devices } from '@playwright/test'

// Credenciales del Docente de prueba (E2E_CORREO, E2E_CLAVE) en .env.local, que no se sube a git
try { process.loadEnvFile('.env.local') } catch { /* sin archivo: se usan las variables del sistema */ }

// Sin E2E_BASE_URL se prueba la app local (levanta "npm run dev"); con ella, la URL publicada (Vercel)
const baseURL = process.env.E2E_BASE_URL || 'http://localhost:5173'

export default defineConfig({
    testDir: './e2e',
    fullyParallel: false,
    workers: 1,
    retries: 0,
    timeout: 60_000,
    expect: { timeout: 10_000 },
    reporter: [['list'], ['html', { open: 'never' }]],
    use: {
        baseURL,
        locale: 'es-BO',
        timezoneId: 'America/La_Paz',
        trace: 'retain-on-failure',
    },
    projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
    webServer: process.env.E2E_BASE_URL ? undefined : {
        command: 'npm run dev',
        url: baseURL,
        reuseExistingServer: true,
        timeout: 120_000,
    },
})
