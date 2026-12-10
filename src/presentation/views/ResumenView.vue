<script setup>
import { ref, computed, watch, onMounted } from 'vue'
import { useRoute } from 'vue-router'
import { auth, casosDeUso } from '../../infrastructure/container.js'
import { useCatalogo, cursoInicial } from '../composables/useCatalogo.js'
import { descargarArchivo } from '../descargar.js'
import GraficoDistribucion from '../components/GraficoDistribucion.vue'
import GraficoEvolucion from '../components/GraficoEvolucion.vue'

const route = useRoute()
const { cargar: cargarCatalogo, etiqueta } = useCatalogo()
const NIVELES = { NORMAL: 'Normal', PRECAUCION: 'Precaución', CRITICO: 'Crítico' }
const num = (v) => (v === '' || v === null || v === undefined ? null : Number(v))
const minimoNum = () => (minimo.value === '' || minimo.value === null ? NaN : Number(minimo.value))

const vista = ref('resumen') // resumen | graficos
const cursos = ref([])
const cursoId = ref('')
const minimo = ref(75)
const nivel = ref('') // '' = todos
const pctDesde = ref('')
const pctHasta = ref('')
const orden = ref('nombre') // nombre | menor

const filas = ref([])
const distribucion = ref(null)
const estudiantes = ref([])
const consultado = ref(false)
const cargando = ref(false)
const error = ref('')

const estudianteId = ref('')
const evolucion = ref(null)
const cargandoEvolucion = ref(false)
const errorEvolucion = ref('')

const ordenadas = computed(() => orden.value === 'menor'
    ? [...filas.value].sort((a, b) => (a.sinDatos - b.sinDatos) || (a.porcentaje - b.porcentaje))
    : filas.value)
const filtrosActivos = computed(() => !!(nivel.value || pctDesde.value !== '' || pctHasta.value !== ''))

function parametros() {
    return {
        cursoId: cursoId.value, minimo: minimoNum(), nivel: nivel.value || null,
        pctDesde: num(pctDesde.value), pctHasta: num(pctHasta.value),
    }
}

function limpiar() {
    filas.value = []; distribucion.value = null; consultado.value = false; error.value = ''
    estudianteId.value = ''; evolucion.value = null; errorEvolucion.value = ''
}

async function consultar() {
    if (cargando.value || !cursoId.value) return
    limpiar()
    cargando.value = true
    try {
        const p = parametros()
        filas.value = await casosDeUso.consultarResumen.ejecutar(p)
        distribucion.value = await casosDeUso.consultarGraficos.distribucion({ cursoId: p.cursoId, minimo: p.minimo })
        consultado.value = true
    } catch (e) {
        error.value = e.message; filas.value = []; distribucion.value = null
    } finally { cargando.value = false }
}

async function exportar() {
    error.value = ''
    try {
        const { nombreArchivo, contenido } = await casosDeUso.exportarCsv.resumen(parametros())
        descargarArchivo(nombreArchivo, contenido)
    } catch (e) { error.value = e.message }
}

async function cargarEvolucion() {
    errorEvolucion.value = ''; evolucion.value = null
    if (!estudianteId.value) return
    cargandoEvolucion.value = true
    try {
        evolucion.value = await casosDeUso.consultarGraficos.evolucion({
            cursoId: cursoId.value, estudianteId: estudianteId.value, minimo: minimoNum(),
        })
    } catch (e) { errorEvolucion.value = e.message } finally { cargandoEvolucion.value = false }
}

function quitarFiltros() { nivel.value = ''; pctDesde.value = ''; pctHasta.value = '' }

watch(estudianteId, cargarEvolucion)
watch(cursoId, async () => {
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
        if (elegido) { cursoId.value = elegido.id; await consultar() }
    } catch (e) { error.value = e.message }
})
</script>

<template>
    <div class="panel-doble">
        <aside>
            <form class="tarjeta" @submit.prevent="consultar">
                <h2>Resumen del curso</h2>
                <p class="sub">Los campos con * son obligatorios.</p>
                <fieldset :disabled="cargando">
                    <label class="req" for="curso">Curso</label>
                    <select id="curso" v-model="cursoId" required>
                        <option value="" disabled>— Elija un curso —</option>
                        <option v-for="c in cursos" :key="c.id" :value="c.id">{{ etiqueta(c) }}</option>
                    </select>

                    <label class="req" for="min">Mínimo de asistencia (%)</label>
                    <input id="min" v-model="minimo" v-filtro="'entero'" type="number" min="0" max="100" step="1" required />

                    <label for="nivel">Filtrar por nivel</label>
                    <select id="nivel" v-model="nivel">
                        <option value="">Todos los niveles</option>
                        <option value="NORMAL">Normal</option>
                        <option value="PRECAUCION">Precaución</option>
                        <option value="CRITICO">Crítico</option>
                        <option value="SIN_DATOS">Sin datos</option>
                    </select>

                    <label>Filtrar por rango de porcentaje</label>
                    <div class="fila">
                        <div><input v-model="pctDesde" v-filtro="'entero'" type="number" min="0" max="100" step="1" placeholder="Desde"
                                aria-label="Porcentaje desde" /></div>
                        <div><input v-model="pctHasta" v-filtro="'entero'" type="number" min="0" max="100" step="1" placeholder="Hasta"
                                aria-label="Porcentaje hasta" /></div>
                    </div>
                    <small class="ayuda">Los estudiantes sin datos no tienen porcentaje y quedan fuera de este
                        rango.</small>

                    <button class="bloque" type="submit" :disabled="!cursoId">{{ cargando ? 'Consultando…' : 'Consultar'
                    }}</button>
                    <button v-if="filtrosActivos" class="bloque sec" type="button" style="margin-top:.5rem"
                        @click="quitarFiltros">Quitar filtros</button>
                </fieldset>
                <p v-if="error" class="alerta error" role="alert">{{ error }}</p>
            </form>
        </aside>

        <section class="tarjeta">
            <div class="cab">
                <div class="segmentos">
                    <button type="button" :class="{ activo: vista === 'resumen' }"
                        @click="vista = 'resumen'">Resumen</button>
                    <button type="button" :class="{ activo: vista === 'graficos' }"
                        @click="vista = 'graficos'">Gráficos</button>
                </div>
                <button v-if="vista === 'resumen' && filas.length" type="button" class="sec chico"
                    @click="exportar">Exportar CSV</button>
            </div>

            <p v-if="!consultado" class="vacio">Elige un curso y pulsa «Consultar» para ver el resumen.</p>

            <!-- RESUMEN -->
            <template v-else-if="vista === 'resumen'">
                <div class="stats" style="margin-bottom:1rem">
                    <div class="stat"><small>Estudiantes</small><strong>{{ distribucion.total }}</strong></div>
                    <div class="stat"><small>Normal</small><strong>{{ distribucion.conteo.NORMAL }}</strong></div>
                    <div class="stat"><small>Precaución</small><strong>{{ distribucion.conteo.PRECAUCION }}</strong>
                    </div>
                    <div class="stat"><small>Crítico</small><strong>{{ distribucion.conteo.CRITICO }}</strong></div>
                    <div class="stat"><small>Sin datos</small><strong>{{ distribucion.conteo.SIN_DATOS }}</strong></div>
                </div>

                <div class="cab">
                    <h2>Estudiantes <span class="badge b-gris">{{ filas.length }}</span></h2>
                    <select v-model="orden" style="max-width:240px" aria-label="Ordenar">
                        <option value="nombre">Orden alfabético</option>
                        <option value="menor">Menor asistencia primero</option>
                    </select>
                </div>

                <p v-if="!distribucion.total" class="vacio">Este curso aún no tiene estudiantes inscritos.</p>
                <p v-else-if="!filas.length" class="vacio">Ningún estudiante cumple los filtros aplicados.</p>
                <div v-else class="tabla-wrap">
                    <table>
                        <thead>
                            <tr>
                                <th>CI</th>
                                <th>Estudiante</th>
                                <th class="num">Pres.</th>
                                <th class="num">Aus.</th>
                                <th class="num">Just.</th>
                                <th class="num">Sesiones</th>
                                <th>Asistencia</th>
                                <th>Nivel</th>
                            </tr>
                        </thead>
                        <tbody>
                            <tr v-for="f in ordenadas" :key="f.estudiante.id">
                                <td>{{ f.estudiante.codigo }}</td>
                                <td>{{ f.estudiante.nombreCompleto }}</td>
                                <td class="num">{{ f.presentes }}</td>
                                <td class="num">{{ f.ausentes }}</td>
                                <td class="num">{{ f.justificados }}</td>
                                <td class="num">{{ f.computables }}</td>
                                <td>
                                    <template v-if="f.sinDatos">—</template>
                                    <template v-else>
                                        <strong>{{ f.porcentaje.toFixed(2) }} %</strong>
                                        <div class="barra-prog mini">
                                            <div class="relleno" :class="f.nivel"
                                                :style="{ width: f.porcentaje + '%' }">
                                            </div>
                                            <div class="minimo" :style="{ left: minimo + '%' }"></div>
                                        </div>
                                    </template>
                                </td>
                                <td>
                                    <span v-if="f.sinDatos" class="badge b-gris">Sin datos</span>
                                    <span v-else class="badge" :class="f.nivel">{{ NIVELES[f.nivel] }}</span>
                                </td>
                            </tr>
                        </tbody>
                    </table>
                </div>
                <p class="ayuda" style="margin-top:.75rem">Las ausencias justificadas no cuentan como sesiones
                    realizadas.
                    Solo se listan los estudiantes con inscripción activa.</p>
            </template>

            <!-- GRÁFICOS -->
            <template v-else>
                <h2>Distribución por niveles</h2>
                <p class="sub">Estudiantes del curso según su nivel (mínimo {{ minimo }} %), sin aplicar filtros.</p>
                <GraficoDistribucion :conteo="distribucion.conteo" :total="distribucion.total" />

                <h2 style="margin-top:1.5rem">Evolución de un estudiante</h2>
                <label for="est-graf">Estudiante</label>
                <select id="est-graf" v-model="estudianteId" style="max-width:340px">
                    <option value="" disabled>— Elija un estudiante —</option>
                    <option v-for="e in estudiantes" :key="e.id" :value="e.id">{{ e.nombreCompleto }}</option>
                </select>
                <p v-if="errorEvolucion" class="alerta error" role="alert">{{ errorEvolucion }}</p>
                <p v-if="!estudianteId" class="vacio">Elige un estudiante para ver su evolución.</p>
                <p v-else-if="cargandoEvolucion" class="vacio">Cargando…</p>
                <GraficoEvolucion v-else-if="evolucion" :puntos="evolucion.puntos" :minimo="evolucion.minimo" />
            </template>
        </section>
    </div>
</template>