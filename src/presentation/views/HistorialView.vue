<script setup>
import { ref, computed, watch, onMounted } from 'vue'
import { useRoute } from 'vue-router'
import { auth, casosDeUso } from '../../infrastructure/container.js'
import { useCatalogo, cursoInicial } from '../composables/useCatalogo.js'
import { descargarArchivo } from '../descargar.js'

const route = useRoute()
const { cargar: cargarCatalogo, etiqueta } = useCatalogo()
const fmt = (d) => d.split('-').reverse().join('/')
const NIVELES = { NORMAL: 'Normal', PRECAUCION: 'Precaución', CRITICO: 'Crítico' }

const cursos = ref([])
const estudiantes = ref([])
const cursoId = ref('')
const modo = ref('estudiante') // estudiante | sesion
const estudianteId = ref('')
const fecha = ref('')
const desde = ref('')
const hasta = ref('')
const minimo = ref(75)
const registros = ref([])
const resultado = ref(null)
const consultado = ref(false)
const cargando = ref(false)
const error = ref('')
const estadoFiltro = ref('TODOS')

const nombre = (id) => estudiantes.value.find((e) => e.id === id)?.nombreCompleto ?? '—'
const estudianteSel = computed(() => estudiantes.value.find((e) => e.id === estudianteId.value))
const visibles = computed(() =>
    estadoFiltro.value === 'TODOS' ? registros.value : registros.value.filter((r) => r.estado === estadoFiltro.value))

function limpiar() {
    registros.value = []; resultado.value = null; consultado.value = false; error.value = ''; estadoFiltro.value = 'TODOS'
}

async function consultar() {
    if (cargando.value) return
    limpiar()
    cargando.value = true
    try {
        registros.value = await casosDeUso.consultarHistorial.ejecutar({
            cursoId: cursoId.value,
            estudianteId: modo.value === 'estudiante' ? estudianteId.value : null,
            fecha: modo.value === 'sesion' ? fecha.value : null,
            desde: desde.value || null,
            hasta: hasta.value || null,
        })
        if (modo.value === 'estudiante') {
            resultado.value = await casosDeUso.calcularPorcentaje.ejecutar({
                cursoId: cursoId.value, estudianteId: estudianteId.value, minimo: Number(minimo.value),
            })
        }
        consultado.value = true
    } catch (e) {
        error.value = e.message; registros.value = []; resultado.value = null
    } finally { cargando.value = false }
}

// RF-16: exporta lo que se ve en pantalla (mismo rango de fechas y mismo filtro de estado)
async function exportar() {
    error.value = ''
    try {
        const { nombreArchivo, contenido } = await casosDeUso.exportarCsv.historial({
            cursoId: cursoId.value,
            estudianteId: estudianteId.value,
            desde: desde.value || null,
            hasta: hasta.value || null,
            estado: estadoFiltro.value === 'TODOS' ? null : estadoFiltro.value,
        })
        descargarArchivo(nombreArchivo, contenido)
    } catch (e) { error.value = e.message }
}

watch(modo, limpiar)
watch(cursoId, async () => {
    estudianteId.value = ''
    limpiar()
    try {
        estudiantes.value = cursoId.value ? await casosDeUso.consultarHistorial.estudiantesDelCurso(cursoId.value) : []
    } catch (e) { error.value = e.message }
})
onMounted(async () => {
    try {
        const u = await auth.usuarioActual()
        await cargarCatalogo()
        cursos.value = await casosDeUso.registrarCurso.listarMisCursos(u.id)
        const elegido = cursoInicial(cursos.value, route.query.curso)
        if (elegido) cursoId.value = elegido.id
    } catch (e) { error.value = e.message }
})
</script>

<template>
    <div class="panel-doble">
        <aside>
            <form class="tarjeta" @submit.prevent="consultar">
                <h2>Consulta</h2>
                <p class="sub">Los campos con * son obligatorios.</p>
                <fieldset :disabled="cargando">
                    <label class="req" for="curso">Curso</label>
                    <select id="curso" v-model="cursoId" required>
                        <option value="" disabled>— Elija un curso —</option>
                        <option v-for="c in cursos" :key="c.id" :value="c.id">{{ etiqueta(c) }}</option>
                    </select>

                    <label>Consultar por</label>
                    <div class="segmentos">
                        <button type="button" :class="{ activo: modo === 'estudiante' }"
                            @click="modo = 'estudiante'">Estudiante</button>
                        <button type="button" :class="{ activo: modo === 'sesion' }"
                            @click="modo = 'sesion'">Sesión</button>
                    </div>

                    <template v-if="modo === 'estudiante'">
                        <label class="req" for="est">Estudiante</label>
                        <select id="est" v-model="estudianteId" required :disabled="!cursoId">
                            <option value="" disabled>— Elija un estudiante —</option>
                            <option v-for="e in estudiantes" :key="e.id" :value="e.id">{{ e.nombreCompleto }}</option>
                        </select>
                        <div class="fila">
                            <div><label for="desde">Desde</label><input id="desde" v-model="desde" type="date"
                                    :max="hasta || undefined" /></div>
                            <div><label for="hasta">Hasta</label><input id="hasta" v-model="hasta" type="date"
                                    :min="desde || undefined" /></div>
                        </div>
                        <label class="req" for="min">Mínimo de asistencia (%)</label>
                        <input id="min" v-model="minimo" v-filtro="'entero'" type="number" min="0" max="100" step="1" required />
                    </template>

                    <template v-else>
                        <label class="req" for="fecha">Fecha de la sesión</label>
                        <input id="fecha" v-model="fecha" type="date" required />
                    </template>

                    <button class="bloque" type="submit" :disabled="!cursoId">{{ cargando ? 'Consultando…' : 'Consultar'
                    }}</button>
                </fieldset>
                <p v-if="error" class="alerta error" role="alert">{{ error }}</p>
            </form>
        </aside>

        <div>
            <section v-if="resultado" class="tarjeta">
                <div class="cab">
                    <h2>{{ estudianteSel?.nombreCompleto }}</h2>
                    <span v-if="!resultado.sinDatos" class="badge" :class="resultado.nivel">{{ NIVELES[resultado.nivel]
                    }}</span>
                </div>
                <p v-if="resultado.sinDatos" class="vacio">Sin datos: no hay sesiones computables (0.00 %).</p>
                <template v-else>
                    <div class="porcentaje">{{ resultado.porcentaje.toFixed(2) }} %</div>
                    <div class="barra-prog">
                        <div class="relleno" :class="resultado.nivel" :style="{ width: resultado.porcentaje + '%' }">
                        </div>
                        <div class="minimo" :style="{ left: resultado.minimo + '%' }"
                            :title="'Mínimo ' + resultado.minimo + ' %'"></div>
                    </div>
                    <div class="stats">
                        <div class="stat"><small>Presentes</small><strong>{{ resultado.presentes }}</strong></div>
                        <div class="stat"><small>Sesiones computables</small><strong>{{ resultado.computables
                        }}</strong></div>
                        <div class="stat"><small>Mínimo exigido</small><strong>{{ resultado.minimo }} %</strong></div>
                    </div>
                    <p class="ayuda">Resumen general del curso: no depende del rango de fechas. Las ausencias
                        justificadas no se computan.</p>
                </template>
            </section>

            <section class="tarjeta">
                <div class="cab">
                    <h2>Registros <span v-if="consultado" class="badge b-gris">{{ visibles.length }}</span></h2>
                    <button v-if="modo === 'estudiante' && visibles.length" type="button" class="sec chico"
                        @click="exportar">Exportar CSV</button>
                    <div v-if="registros.length" class="segmentos">
                        <button type="button" :class="{ activo: estadoFiltro === 'TODOS' }"
                            @click="estadoFiltro = 'TODOS'">Todos</button>
                        <button type="button" :class="{ activo: estadoFiltro === 'PRESENTE' }"
                            @click="estadoFiltro = 'PRESENTE'">Presentes</button>
                        <button type="button" :class="{ activo: estadoFiltro === 'AUSENTE' }"
                            @click="estadoFiltro = 'AUSENTE'">Ausentes</button>
                        <button type="button" :class="{ activo: estadoFiltro === 'JUSTIFICADO' }"
                            @click="estadoFiltro = 'JUSTIFICADO'">Justificados</button>
                    </div>
                </div>

                <p v-if="!consultado" class="vacio">Elige un curso y pulsa «Consultar» para ver el historial.</p>
                <p v-else-if="!registros.length" class="vacio">Sin registros</p>
                <p v-else-if="!visibles.length" class="vacio">No hay registros con ese estado.</p>
                <div v-else class="tabla-wrap">
                    <table>
                        <thead>
                            <tr>
                                <th>Fecha</th>
                                <th v-if="modo === 'sesion'">Estudiante</th>
                                <th>Estado</th>
                                <th>Motivo</th>
                            </tr>
                        </thead>
                        <tbody>
                            <tr v-for="r in visibles" :key="r.id">
                                <td>{{ fmt(r.fecha) }}</td>
                                <td v-if="modo === 'sesion'">{{ nombre(r.estudianteId) }}</td>
                                <td><span class="badge" :class="r.estado">{{ r.estado }}</span></td>
                                <td>{{ r.motivo ?? '—' }}</td>
                            </tr>
                        </tbody>
                    </table>
                </div>
            </section>
        </div>
    </div>
</template>