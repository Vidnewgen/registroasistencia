<script setup>
import { ref, computed, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { casosDeUso } from '../../infrastructure/container.js'
import { useCatalogo } from '../composables/useCatalogo.js'

const router = useRouter()
const { cargar: cargarCatalogo, materia } = useCatalogo()
const fmt = (d) => d.split('-').reverse().join('/')

const estudiante = ref(null)
const items = ref([]) // { curso, inscripcion }
const filtro = ref('todos') // todos | abiertos | cerrados
const cargando = ref(true)
const error = ref('')

const nombreMateria = (c) => materia(c.materiaId)?.nombre ?? 'Materia'
const conteo = computed(() => ({
    todos: items.value.length,
    abiertos: items.value.filter((i) => !i.curso.cerrado).length,
    cerrados: items.value.filter((i) => i.curso.cerrado).length,
}))
const visibles = computed(() =>
    filtro.value === 'todos' ? items.value
        : items.value.filter((i) => (filtro.value === 'cerrados') === i.curso.cerrado))

const verHistorial = (c) => router.push({ name: 'mi-historial', query: { curso: c.id } })

onMounted(async () => {
    try {
        await cargarCatalogo().catch(() => { })
        const r = await casosDeUso.consultarMiHistorial.misCursos()
        estudiante.value = r.estudiante
        items.value = r.cursos
    } catch (e) {
        error.value = e.message
    } finally {
        cargando.value = false
    }
})
</script>

<template>
    <section class="tarjeta">
        <div class="cab">
            <div>
                <h2>Mis cursos</h2>
                <p v-if="estudiante" class="sub">{{ estudiante.nombreCompleto }} · CI {{ estudiante.codigo }}</p>
            </div>
            <div class="segmentos">
                <button type="button" :class="{ activo: filtro === 'todos' }" @click="filtro = 'todos'">Todos ({{
                    conteo.todos }})</button>
                <button type="button" :class="{ activo: filtro === 'abiertos' }" @click="filtro = 'abiertos'">Abiertos
                    ({{ conteo.abiertos }})</button>
                <button type="button" :class="{ activo: filtro === 'cerrados' }" @click="filtro = 'cerrados'">Cerrados
                    ({{ conteo.cerrados }})</button>
            </div>
        </div>

        <p v-if="error" class="alerta error" role="alert">{{ error }}</p>
        <p v-else-if="cargando" class="vacio">Cargando…</p>
        <p v-else-if="!visibles.length" class="vacio">
            {{ items.length ? 'No hay cursos con este filtro.' :
                'Aún no estás inscrito en ningún curso. Tu Docente debe registrarte con tu carnet.' }}
        </p>

        <div class="cursos-grid">
            <article v-for="i in visibles" :key="i.curso.id" class="curso" :class="{ cerrado: i.curso.cerrado }">
                <div class="cab-curso">
                    <h3>{{ nombreMateria(i.curso) }}</h3>
                    <span class="badge" :class="i.curso.cerrado ? 'b-gris' : 'b-ok'">{{ i.curso.cerrado ? 'Cerrado' :
                        'Abierto' }}</span>
                </div>
                <div class="meta">Gestión {{ i.curso.gestion }} · {{ i.curso.paralelo ? 'Paralelo ' + i.curso.paralelo :
                    'Sin paralelo' }}</div>
                <div class="meta">{{ fmt(i.curso.fechaInicio) }} → {{ fmt(i.curso.fechaFin) }}</div>
                <div v-if="!i.inscripcion.activa" class="meta">
                    <span class="badge b-aviso">Retirado</span>
                </div>
                <div class="acciones">
                    <button class="chico" @click="verHistorial(i.curso)">Ver historial</button>
                </div>
            </article>
        </div>
    </section>
</template>