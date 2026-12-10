<script setup>
import { ref, computed, watch, onMounted } from 'vue'
import { useRoute } from 'vue-router'
import { casosDeUso } from '../../infrastructure/container.js'
import { useCatalogo, cursoInicial } from '../composables/useCatalogo.js'

const route = useRoute()
const { cargar: cargarCatalogo, etiqueta } = useCatalogo()
const fmt = (d) => d.split('-').reverse().join('/')
const NIVELES = { NORMAL: 'Normal', PRECAUCION: 'Precaución', CRITICO: 'Crítico' }

const cursos = ref([])
const cursoId = ref('')
const registros = ref([])
const resultado = ref(null)
const consultado = ref(false)
const cargando = ref(false)
const error = ref('')
const estadoFiltro = ref('TODOS')

const cursoSel = computed(() => cursos.value.find((c) => c.id === cursoId.value))
const visibles = computed(() =>
    estadoFiltro.value === 'TODOS' ? registros.value : registros.value.filter((r) => r.estado === estadoFiltro.value))

function limpiar() {
    registros.value = []; resultado.value = null; consultado.value = false; error.value = ''; estadoFiltro.value = 'TODOS'
}

watch(cursoId, async (id) => {
    limpiar()
    if (!id) return
    cargando.value = true
    try {
        const r = await casosDeUso.consultarMiHistorial.miHistorial({ cursoId: id })
        if (cursoId.value !== id) return // el estudiante cambió de curso mientras cargaba
        registros.value = r.registros
        resultado.value = r.resultado
        consultado.value = true
    } catch (e) {
        if (cursoId.value === id) error.value = e.message
    } finally {
        if (cursoId.value === id) cargando.value = false
    }
})

onMounted(async () => {
    try {
        await cargarCatalogo().catch(() => { })
        const r = await casosDeUso.consultarMiHistorial.misCursos()
        cursos.value = r.cursos.map((i) => i.curso)
        const elegido = cursoInicial(cursos.value, route.query.curso)
        if (elegido) cursoId.value = elegido.id
    } catch (e) {
        error.value = e.message
    }
})
</script>

<template>
    <div class="panel-doble">
        <aside>
            <div class="tarjeta">
                <h2>Mi historial</h2>
                <label class="req" for="curso">Curso</label>
                <select id="curso" v-model="cursoId" :disabled="cargando">
                    <option value="" disabled>— Elija un curso —</option>
                    <option v-for="c in cursos" :key="c.id" :value="c.id">{{ etiqueta(c) }}</option>
                </select>
                <p v-if="error" class="alerta error" role="alert">{{ error }}</p>
            </div>
        </aside>

        <div>
            <section v-if="resultado" class="tarjeta">
                <div class="cab">
                    <h2>{{ cursoSel ? etiqueta(cursoSel) : 'Curso' }}</h2>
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
                    <p class="ayuda">Las ausencias justificadas no se computan.</p>
                </template>
            </section>

            <section class="tarjeta">
                <div class="cab">
                    <h2>Registros <span v-if="consultado" class="badge b-gris">{{ visibles.length }}</span></h2>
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

                <p v-if="cargando" class="vacio">Cargando…</p>
                <p v-else-if="!cursoId" class="vacio">Elige un curso para ver tu historial.</p>
                <p v-else-if="!consultado" class="vacio"></p>
                <p v-else-if="!registros.length" class="vacio">Sin registros</p>
                <p v-else-if="!visibles.length" class="vacio">No hay registros con ese estado.</p>
                <div v-else class="tabla-wrap">
                    <table>
                        <thead>
                            <tr>
                                <th>Fecha</th>
                                <th>Estado</th>
                                <th>Motivo</th>
                            </tr>
                        </thead>
                        <tbody>
                            <tr v-for="r in visibles" :key="r.id">
                                <td>{{ fmt(r.fecha) }}</td>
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