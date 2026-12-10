<script setup>
import { ref, computed, watch, onMounted } from 'vue'
import { useRoute } from 'vue-router'
import { auth, casosDeUso } from '../../infrastructure/container.js'
import { hoy } from '../../domain/fechas.js'
import { useCatalogo, cursoInicial } from '../composables/useCatalogo.js'

const route = useRoute()
const { cargar: cargarCatalogo, etiqueta } = useCatalogo()
const fmt = (d) => d.split('-').reverse().join('/')

const vista = ref('tomar') // tomar | corregir | justificar
const cursos = ref([])
const cursoId = ref('')
const fecha = ref(hoy())
const pendientes = ref([])
const total = ref(0)
const buscar = ref('')
const ausencias = ref([])
const delDia = ref([]) // registros de hoy (corregibles)
const fechaAusencias = ref(hoy()) // filtro de "Justificar ausencias" ('' = todas las fechas)
const justificando = ref(null) // id de la asistencia que se está justificando
const motivo = ref('')
const guardando = ref(false)
const error = ref('')
const exito = ref('')

const marcados = computed(() => total.value - pendientes.value.length)
const avance = computed(() => (total.value ? Math.round((marcados.value / total.value) * 100) : 0))
const filtrados = computed(() => {
    const t = buscar.value.trim().toLowerCase()
    return t ? pendientes.value.filter((e) => `${e.codigo} ${e.nombreCompleto}`.toLowerCase().includes(t)) : pendientes.value
})

/* ---------- Tomar asistencia (solo hoy) ---------- */
async function cargar() {
    error.value = exito.value = ''
    buscar.value = ''
    pendientes.value = []
    total.value = 0
    if (!cursoId.value) return
    try {
        fecha.value = hoy()
        const u = await auth.usuarioActual()
        pendientes.value = await casosDeUso.registrarAsistencia.listarPendientes({
            docenteId: u.id, cursoId: cursoId.value, fecha: fecha.value,
        })
        total.value = (await casosDeUso.consultarHistorial.estudiantesDelCurso(cursoId.value)).length
    } catch (e) { error.value = e.message }
}

async function marcar(est, estado) {
    if (guardando.value) return
    error.value = exito.value = ''
    if (fecha.value !== hoy()) { // la pantalla quedó abierta de un día para otro
        await cargar()
        error.value = 'Cambió el día: se recargó la lista de hoy.'
        return
    }
    guardando.value = true
    try {
        const u = await auth.usuarioActual()
        await casosDeUso.registrarAsistencia.ejecutar({
            docenteId: u.id, cursoId: cursoId.value, estudianteId: est.id, fecha: fecha.value, estado,
        })
        pendientes.value = pendientes.value.filter((p) => p.id !== est.id)
        exito.value = `${est.nombreCompleto}: ${estado === 'PRESENTE' ? 'presente' : 'ausente'}`
    } catch (e) { error.value = e.message } finally { guardando.value = false }
}

/* ---------- Corregir asistencia de hoy (RF-08) ---------- */
async function cargarHoy() {
    delDia.value = []
    if (!cursoId.value) return
    try {
        const u = await auth.usuarioActual()
        delDia.value = await casosDeUso.modificarAsistencia.listarHoy({ docenteId: u.id, cursoId: cursoId.value })
    } catch (e) { error.value = e.message }
}

async function corregir(item, estado) {
    if (guardando.value) return
    error.value = exito.value = ''
    guardando.value = true
    try {
        const u = await auth.usuarioActual()
        await casosDeUso.modificarAsistencia.corregir({ docenteId: u.id, asistenciaId: item.asistencia.id, estado })
        exito.value = `${item.estudiante.nombreCompleto}: corregido a ${estado === 'PRESENTE' ? 'presente' : 'ausente'}`
        await cargarHoy()
    } catch (e) { error.value = e.message } finally { guardando.value = false }
}

/* ---------- Justificar ausencias ---------- */
function abrir(item) { justificando.value = item.asistencia.id; motivo.value = ''; error.value = exito.value = '' }
function cancelar() { justificando.value = null; motivo.value = '' }

async function cargarAusencias() {
    cancelar()
    ausencias.value = []
    if (!cursoId.value) return
    try {
        const u = await auth.usuarioActual()
        ausencias.value = await casosDeUso.modificarAsistencia.listarAusencias({
            docenteId: u.id, cursoId: cursoId.value, fecha: fechaAusencias.value || null,
        })
    } catch (e) { error.value = e.message }
}

async function justificar(item) {
    if (guardando.value) return
    error.value = exito.value = ''
    guardando.value = true
    try {
        const u = await auth.usuarioActual()
        await casosDeUso.modificarAsistencia.justificar({
            docenteId: u.id, asistenciaId: item.asistencia.id, motivo: motivo.value,
        })
        exito.value = `${item.estudiante?.nombreCompleto ?? 'Estudiante'}: ausencia del ${fmt(item.asistencia.fecha)} justificada`
        await cargarAusencias()
    } catch (e) { error.value = e.message } finally { guardando.value = false }
}

const CARGADORES = { tomar: cargar, corregir: cargarHoy, justificar: cargarAusencias }
function recargar() {
    error.value = exito.value = ''
    return CARGADORES[vista.value]()
}

watch([cursoId, vista], recargar)
watch(fechaAusencias, () => { if (vista.value === 'justificar') recargar() })
onMounted(async () => {
    try {
        const u = await auth.usuarioActual()
        await cargarCatalogo()
        cursos.value = (await casosDeUso.registrarCurso.listarMisCursos(u.id)).filter((c) => !c.cerrado)
        const elegido = cursoInicial(cursos.value, route.query.curso)
        if (elegido) cursoId.value = elegido.id
    } catch (e) { error.value = e.message }
})
</script>

<template>
    <div class="panel-doble">
        <aside>
            <div class="tarjeta">
                <h2>{{ {
                    tomar: 'Sesión de hoy', corregir: 'Corregir asistencia de hoy',
                    justificar: 'Justificar ausencias'
                }[vista] }}</h2>
                <label class="req" for="curso">Curso</label>
                <select id="curso" v-model="cursoId">
                    <option value="" disabled>— Elija un curso —</option>
                    <option v-for="c in cursos" :key="c.id" :value="c.id">{{ etiqueta(c) }}</option>
                </select>

                <template v-if="vista === 'tomar'">
                    <label for="fecha">Fecha de la sesión</label>
                    <input id="fecha" :value="fmt(fecha)" disabled />
                    <small class="ayuda">Solo se registra la asistencia del día de hoy.</small>

                    <template v-if="cursoId && total">
                        <label>Avance</label>
                        <div class="barra-prog" style="margin-top:.25rem">
                            <div class="relleno avance" :style="{ width: avance + '%' }"></div>
                        </div>
                        <small class="ayuda">{{ marcados }} de {{ total }} estudiantes marcados ({{ avance }} %)</small>
                    </template>
                </template>
                <small v-else-if="vista === 'corregir'" class="ayuda" style="display:block;margin-top:.5rem">
                    Solo se corrige la asistencia registrada hoy, y solo entre presente y ausente.
                </small>
                <small v-else class="ayuda" style="display:block;margin-top:.5rem">
                    Una ausencia solo cambia a justificada indicando el motivo.
                </small>

                <p v-if="error" class="alerta error" role="alert">{{ error }}</p>
                <p v-if="exito" class="alerta exito" role="status">{{ exito }}</p>
            </div>
        </aside>

        <section class="tarjeta">
            <div class="segmentos" style="margin-bottom:1rem">
                <button type="button" :class="{ activo: vista === 'tomar' }" @click="vista = 'tomar'">Tomar
                    asistencia</button>
                <button type="button" :class="{ activo: vista === 'corregir' }" @click="vista = 'corregir'">Corregir
                    hoy</button>
                <button type="button" :class="{ activo: vista === 'justificar' }"
                    @click="vista = 'justificar'">Justificar
                    ausencias</button>
            </div>

            <!-- TOMAR ASISTENCIA -->
            <template v-if="vista === 'tomar'">
                <div class="cab">
                    <h2>Pendientes <span v-if="cursoId" class="badge b-gris">{{ pendientes.length }}</span></h2>
                    <input v-if="pendientes.length" v-model="buscar" type="search" placeholder="Buscar por CI o nombre"
                        style="max-width:260px" aria-label="Buscar estudiante" />
                </div>

                <p v-if="!cursoId" class="vacio">Selecciona un curso para tomar la asistencia de hoy.</p>
                <p v-else-if="!total" class="vacio">Este curso no tiene estudiantes inscritos.</p>
                <p v-else-if="!pendientes.length" class="vacio">✓ Asistencia de hoy completa. No quedan estudiantes por
                    marcar.</p>
                <p v-else-if="!filtrados.length" class="vacio">Sin coincidencias para «{{ buscar }}».</p>
                <div v-else class="tabla-wrap">
                    <table>
                        <thead>
                            <tr>
                                <th>CI</th>
                                <th>Estudiante</th>
                                <th></th>
                            </tr>
                        </thead>
                        <tbody>
                            <tr v-for="e in filtrados" :key="e.id">
                                <td>{{ e.codigo }}</td>
                                <td>{{ e.nombreCompleto }}</td>
                                <td class="acciones">
                                    <button class="ok chico" :disabled="guardando"
                                        @click="marcar(e, 'PRESENTE')">Presente</button>
                                    <button class="mal chico" :disabled="guardando"
                                        @click="marcar(e, 'AUSENTE')">Ausente</button>
                                </td>
                            </tr>
                        </tbody>
                    </table>
                </div>
            </template>

            <!-- CORREGIR HOY -->
            <template v-else-if="vista === 'corregir'">
                <div class="cab">
                    <h2>Registros de hoy <span v-if="cursoId" class="badge b-gris">{{ delDia.length }}</span></h2>
                </div>

                <p v-if="!cursoId" class="vacio">Selecciona un curso para ver los registros de hoy.</p>
                <p v-else-if="!delDia.length" class="vacio">Aún no hay asistencia registrada hoy en este curso.</p>
                <div v-else class="tabla-wrap">
                    <table>
                        <thead>
                            <tr>
                                <th>CI</th>
                                <th>Estudiante</th>
                                <th>Estado</th>
                                <th></th>
                            </tr>
                        </thead>
                        <tbody>
                            <tr v-for="it in delDia" :key="it.asistencia.id">
                                <td>{{ it.estudiante.codigo }}</td>
                                <td>{{ it.estudiante.nombreCompleto }}</td>
                                <td><span class="badge" :class="it.asistencia.estado">{{ it.asistencia.estado }}</span>
                                </td>
                                <td class="acciones">
                                    <button v-if="it.asistencia.estado === 'PRESENTE'" class="mal chico"
                                        :disabled="guardando" @click="corregir(it, 'AUSENTE')">Cambiar a
                                        ausente</button>
                                    <button v-else-if="it.asistencia.estado === 'AUSENTE'" class="ok chico"
                                        :disabled="guardando" @click="corregir(it, 'PRESENTE')">Cambiar a
                                        presente</button>
                                    <span v-else class="sub">Justificada</span>
                                </td>
                            </tr>
                        </tbody>
                    </table>
                </div>
            </template>

            <!-- JUSTIFICAR AUSENCIAS -->
            <template v-else>
                <div class="cab">
                    <h2>Ausencias <span v-if="cursoId" class="badge b-gris">{{ ausencias.length }}</span></h2>
                    <div v-if="cursoId" class="filtro-fecha">
                        <input v-model="fechaAusencias" type="date" :max="hoy()" aria-label="Fecha de las ausencias" />
                        <div class="segmentos">
                            <button type="button" :class="{ activo: fechaAusencias === hoy() }"
                                @click="fechaAusencias = hoy()">Hoy</button>
                            <button type="button" :class="{ activo: !fechaAusencias }"
                                @click="fechaAusencias = ''">Todas</button>
                        </div>
                    </div>
                </div>

                <p v-if="!cursoId" class="vacio">Selecciona un curso para ver sus ausencias.</p>
                <p v-else-if="!ausencias.length" class="vacio">{{ fechaAusencias
                    ? `No hay ausencias por justificar el ${fmt(fechaAusencias)}.`
                    : 'No hay ausencias por justificar en este curso.' }}</p>
                <div v-else class="tabla-wrap">
                    <table>
                        <thead>
                            <tr>
                                <th>Fecha</th>
                                <th>Estudiante</th>
                                <th></th>
                            </tr>
                        </thead>
                        <tbody>
                            <template v-for="it in ausencias" :key="it.asistencia.id">
                                <tr>
                                    <td>{{ fmt(it.asistencia.fecha) }}</td>
                                    <td>{{ it.estudiante?.nombreCompleto ?? '—' }}</td>
                                    <td class="acciones">
                                        <button class="sec chico" :disabled="guardando"
                                            @click="abrir(it)">Justificar</button>
                                    </td>
                                </tr>
                                <tr v-if="justificando === it.asistencia.id" class="fila-form">
                                    <td colspan="3">
                                        <form @submit.prevent="justificar(it)">
                                            <label class="req" :for="'motivo-' + it.asistencia.id">Motivo de la
                                                justificación</label>
                                            <textarea :id="'motivo-' + it.asistencia.id" v-model="motivo" required
                                                maxlength="200"
                                                placeholder="Ej. Certificado médico, trámite, viaje…"></textarea>
                                            <div class="botones">
                                                <button type="button" class="sec chico" :disabled="guardando"
                                                    @click="cancelar">Cancelar</button>
                                                <button type="submit" class="ok chico" :disabled="guardando">
                                                    {{ guardando ? 'Guardando…' : 'Guardar justificación' }}
                                                </button>
                                            </div>
                                        </form>
                                    </td>
                                </tr>
                            </template>
                        </tbody>
                    </table>
                </div>
            </template>
        </section>
    </div>
</template>