// Pruebas de caja negra (RF1 a RF4) sobre la aplicación web.
//
// Cada ejecución crea su propio curso de prueba (paralelo único) y tres estudiantes:
//   A → Presente, B → Ausente, C → Ausente justificado.
// Cada caso guarda su captura de evidencia en evidencias/TC-00X.png.
// Al final, TC-004 cierra ese curso de prueba (el cierre es definitivo).
import { test, expect } from '@playwright/test'

const CORREO = process.env.E2E_CORREO
const CLAVE = process.env.E2E_CLAVE

const sello = Date.now().toString().slice(-6)
const PARALELO = `T${sello}`                      // curso de prueba único en cada ejecución
const A = { ci: `9${sello}1`, nombres: 'Ana', paterno: 'Prueba' }
const B = { ci: `9${sello}2`, nombres: 'Bruno', paterno: 'Prueba' }
const C = { ci: `9${sello}3`, nombres: 'Carla', paterno: 'Prueba' }
const nombreCompleto = (e) => `${e.paterno} ${e.nombres}`

// Fechas en hora de Bolivia, igual que la aplicación
const fechaBolivia = (dias = 0) =>
    new Date(Date.now() + dias * 86_400_000).toLocaleDateString('en-CA', { timeZone: 'America/La_Paz' })
const HOY = fechaBolivia()

test.describe.configure({ mode: 'serial' })

/** @type {import('@playwright/test').Page} */
let page

// Captura de evidencia de la página completa (evidencias/TC-00X.png)
async function evidencia(nombre) {
    await page.evaluate(() => window.scrollTo(0, 0))         // evita que la barra fija tape el contenido
    await page.screenshot({ path: `evidencias/${nombre}.png`, fullPage: true })
}

async function elegirCurso(selector = '#curso') {
    const opcion = page.locator(`${selector} option`, { hasText: `Paralelo ${PARALELO}` })
    await expect(opcion).toHaveCount(1)
    await page.selectOption(selector, await opcion.getAttribute('value'))
}

async function registrarEstudiante(e) {
    await page.fill('#ci', e.ci)
    await page.locator('#ci').blur()
    await expect(page.getByText('Carnet nuevo: complete los datos para registrarlo.')).toBeVisible()
    await page.fill('#nombres', e.nombres)
    await page.fill('#paterno', e.paterno)
    await page.getByRole('button', { name: 'Registrar', exact: true }).click()
    await expect(page.getByText('Estudiante nuevo registrado e inscrito')).toBeVisible()
}

async function marcar(e, boton) {
    const fila = page.locator('tr', { hasText: e.ci })
    await fila.getByRole('button', { name: boton, exact: true }).click()
    await expect(fila).toHaveCount(0)
}

async function consultarHistorialDe(e, minimo = 75) {
    await page.goto('/historial')
    await elegirCurso()
    await page.selectOption('#est', { label: nombreCompleto(e) })
    await page.fill('#min', String(minimo))
    await page.getByRole('button', { name: 'Consultar' }).click()
}

test.beforeAll(async ({ browser }) => {
    if (!CORREO || !CLAVE) throw new Error('Defina E2E_CORREO y E2E_CLAVE en .env.local (Docente de prueba)')
    page = await browser.newPage()

    // Inicio de sesión del Docente
    await page.goto('/login')
    await page.fill('#correo', CORREO)
    await page.fill('#password', CLAVE)
    await page.getByRole('button', { name: 'Ingresar' }).click()
    await expect(page).toHaveURL(/\/cursos/)

    // Curso de prueba vigente hoy
    await page.selectOption('#materia', { index: 1 })
    await page.fill('#paralelo', PARALELO)
    await page.fill('#inicio', fechaBolivia(-7))
    await page.fill('#fin', fechaBolivia(60))
    await page.getByRole('button', { name: 'Guardar curso' }).click()
    await expect(page.getByText('Curso registrado')).toBeVisible()
})

test.afterAll(async () => { await page?.close() })

// ---------------------------------------------------------------- RF1

test('TC-001 · RF1 · Registrar estudiante con datos válidos', async () => {
    await page.goto('/estudiantes')
    await elegirCurso()
    await registrarEstudiante(A)
    await expect(page.locator('tbody tr', { hasText: A.ci })).toContainText(nombreCompleto(A))
    await evidencia('TC-001')
})

test('TC-002 · RF1 · Rechazar estudiante ya inscrito en el curso', async () => {
    await page.fill('#ci', A.ci)
    await page.locator('#ci').blur()
    await expect(page.getByText('Estudiante ya registrado: se inscribirá en este curso.')).toBeVisible()
    await page.getByRole('button', { name: 'Inscribir en el curso' }).click()
    await expect(page.getByRole('alert')).toHaveText('El estudiante ya está inscrito en este curso')
    await evidencia('TC-002')
})

// ---------------------------------------------------------------- RF2

test('TC-003 · RF2 · Registrar asistencia Presente', async () => {
    // Datos previos: B y C también inscritos
    await page.goto('/estudiantes')
    await elegirCurso()
    await registrarEstudiante(B)
    await registrarEstudiante(C)

    await page.goto('/asistencia')
    await elegirCurso()
    await marcar(A, 'Presente')

    await page.getByRole('button', { name: 'Corregir hoy' }).click()
    await expect(page.locator('tr', { hasText: A.ci })).toContainText('PRESENTE')
    await evidencia('TC-003')

    // Datos previos para RF3 y RF4: B ausente, C ausente justificado
    await page.getByRole('button', { name: 'Tomar asistencia' }).click()
    await marcar(B, 'Ausente')
    await marcar(C, 'Ausente')
    await page.getByRole('button', { name: 'Justificar ausencias' }).click()
    await page.locator('tr', { hasText: nombreCompleto(C) }).getByRole('button', { name: 'Justificar' }).click()
    await page.locator('textarea').fill('Certificado médico')
    await page.getByRole('button', { name: 'Guardar justificación' }).click()
    await expect(page.getByText(/ausencia del .* justificada/)).toBeVisible()
})

// ---------------------------------------------------------------- RF3

test('TC-005 · RF3 · Consultar historial de un estudiante', async () => {
    await consultarHistorialDe(A)
    const filas = page.locator('tbody tr')
    await expect(filas).toHaveCount(1)
    await expect(filas.first()).toContainText('PRESENTE')
    await evidencia('TC-005')
})

test('TC-006 · RF3 · Consultar historial de una sesión', async () => {
    await page.getByRole('button', { name: 'Sesión', exact: true }).click()
    await page.fill('#fecha', HOY)
    await page.getByRole('button', { name: 'Consultar' }).click()
    const filas = page.locator('tbody tr')
    await expect(filas).toHaveCount(3)
    await expect(page.locator('tbody tr', { hasText: nombreCompleto(A) })).toContainText('PRESENTE')
    await expect(page.locator('tbody tr', { hasText: nombreCompleto(B) })).toContainText('AUSENTE')
    await expect(page.locator('tbody tr', { hasText: nombreCompleto(C) })).toContainText('JUSTIFICADO')
    await evidencia('TC-006')
})

// ---------------------------------------------------------------- RF4

test('TC-007 · RF4 · Valor límite del nivel (0 %, mínimo 10 y 11)', async () => {
    await consultarHistorialDe(B, 10)
    await expect(page.locator('.porcentaje')).toHaveText('0.00 %')
    await expect(page.locator('.cab .badge').first()).toHaveText('Precaución')
    await evidencia('TC-007a')

    await page.fill('#min', '11')
    await page.getByRole('button', { name: 'Consultar' }).click()
    await expect(page.locator('.cab .badge').first()).toHaveText('Crítico')
    await evidencia('TC-007b')
})

test('TC-008 · RF4 · Estudiante sin sesiones computables', async () => {
    await consultarHistorialDe(C)
    await expect(page.getByText('Sin datos: no hay sesiones computables (0.00 %).')).toBeVisible()
    await evidencia('TC-008')
})

// ---------------------------------------------------------------- RF2 · TC-004 se ejecuta al final: cierra el curso de prueba

test('TC-004 · RF2 · Un curso cerrado no permite registrar asistencia', async () => {
    await page.goto('/cursos')
    const tarjeta = page.locator('article.curso', { hasText: `Paralelo ${PARALELO}` })
    page.once('dialog', (d) => d.accept())
    await tarjeta.getByRole('button', { name: 'Cerrar curso' }).click()
    await expect(tarjeta.locator('.badge')).toHaveText('Cerrado')
    await tarjeta.scrollIntoViewIfNeeded()
    await evidencia('TC-004a')

    await page.goto('/asistencia')
    await page.waitForLoadState('networkidle')                // la lista de cursos ya cargó
    await expect(page.locator('#curso option', { hasText: `Paralelo ${PARALELO}` })).toHaveCount(0)
    // Para la captura se despliega la lista de cursos disponibles (solo cambia cómo se muestra)
    await page.locator('#curso').evaluate((s) => { s.size = s.options.length })
    await evidencia('TC-004b')
})
