<script setup>
import { ref, computed, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { auth, casosDeUso } from '../../infrastructure/container.js'
import { hoy } from '../../domain/fechas.js'
import { useCatalogo } from '../composables/useCatalogo.js'

const router = useRouter()
const { catalogo, cargar: cargarCatalogo, materia } = useCatalogo()
const nombreMateria = (id) => materia(id)?.nombre ?? 'Materia'
const fmt = (d) => d.split('-').reverse().join('/')

const anioActual = Number(hoy().slice(0, 4))
const ANIOS = [anioActual - 1, anioActual, anioActual + 1]
const periodoActual = () => (Number(hoy().slice(5, 7)) <= 6 ? 'I' : 'II')
const vacio = () => ({
    materiaId: '', paralelo: '', periodo: periodoActual(), anio: anioActual, fechaInicio: '', fechaFin: '',
})
const f = ref(vacio())
const formKey = ref(0)
const cursos = ref([])
const filtro = ref('todos') // todos | abiertos | cerrados
const guardando = ref(false)
const errorForm = ref('')
const exitoForm = ref('')
const errorLista = ref('')

const conteo = computed(() => ({
    abiertos: cursos.value.filter((c) => !c.cerrado).length,
    cerrados: cursos.value.filter((c) => c.cerrado).length,
    todos: cursos.value.length,
}))
const visibles = computed(() => cursos.value.filter((c) =>
    filtro.value === 'todos' ? true : filtro.value === 'abiertos' ? !c.cerrado : c.cerrado))

async function cargar() {
    errorLista.value = ''
    try {
        const u = await auth.usuarioActual()
        await cargarCatalogo()
        cursos.value = await casosDeUso.registrarCurso.listarMisCursos(u.id)
    } catch (e) { errorLista.value = e.message }
}

async function guardar() {
    if (guardando.value) return
    errorForm.value = exitoForm.value = ''
    guardando.value = true
    try {
        const u = await auth.usuarioActual()
        const { anio, periodo, paralelo, ...resto } = f.value
        await casosDeUso.registrarCurso.ejecutar({
            docenteId: u.id,
            ...resto,
            paralelo: paralelo.trim().toUpperCase(),
            gestion: `${anio}-${periodo}`,
        })
        exitoForm.value = 'Curso registrado'
        f.value = vacio()
        formKey.value++ // vuelve a montar el formulario: sin campos en rojo
        await cargar()
    } catch (e) { errorForm.value = e.message } finally { guardando.value = false }
}

async function cerrar(c) {
    if (!window.confirm(`¿Cerrar "${nombreMateria(c.materiaId)} · ${c.gestion}"?\nEsta acción es definitiva.`)) return
    errorLista.value = ''
    try {
        const u = await auth.usuarioActual()
        await casosDeUso.cerrarCurso.ejecutar({ docenteId: u.id, cursoId: c.id })
        await cargar()
    } catch (e) { errorLista.value = e.message }
}

const ir = (nombre, c) => router.push({ name: nombre, query: { curso: c.id } })
onMounted(cargar)
</script>

<template>
    <div class="panel-doble">
        <aside>
            <form class="tarjeta" :key="formKey" @submit.prevent="guardar">
                <h2>Registrar curso</h2>
                <p class="sub">Los campos con * son obligatorios.</p>
                <fieldset :disabled="guardando">
                    <label class="req" for="materia">Materia</label>
                    <select id="materia" v-model="f.materiaId" required>
                        <option value="" disabled>— Elija una materia —</option>
                        <option v-for="m in catalogo" :key="m.id" :value="m.id">{{ m.codigo }} · {{ m.nombre }}</option>
                    </select>

                    <label class="req" for="periodo">Gestión</label>
                    <div class="fila">
                        <div>
                            <select id="periodo" v-model="f.periodo" required aria-label="Periodo">
                                <option value="I">I</option>
                                <option value="II">II</option>
                            </select>
                        </div>
                        <div>
                            <select v-model.number="f.anio" required aria-label="Año">
                                <option v-for="a in ANIOS" :key="a" :value="a">{{ a }}</option>
                            </select>
                        </div>
                    </div>
                    <small class="ayuda">Se guardará como {{ f.anio }}-{{ f.periodo }}</small>

                    <label for="paralelo">Paralelo (opcional)</label>
                    <input id="paralelo" v-model.trim="f.paralelo" v-filtro="'paralelo'" maxlength="10" placeholder="A" autocomplete="off" />

                    <div class="fila">
                        <div>
                            <label class="req" for="inicio">Inicio</label>
                            <input id="inicio" v-model="f.fechaInicio" type="date" required
                                :max="f.fechaFin || undefined" />
                        </div>
                        <div>
                            <label class="req" for="fin">Fin</label>
                            <input id="fin" v-model="f.fechaFin" type="date" required
                                :min="f.fechaInicio || undefined" />
                        </div>
                    </div>

                    <p v-if="errorForm" class="alerta error" role="alert">{{ errorForm }}</p>
                    <p v-if="exitoForm" class="alerta exito" role="status">{{ exitoForm }}</p>
                    <button class="bloque" type="submit">{{ guardando ? 'Guardando…' : 'Guardar curso' }}</button>
                </fieldset>
            </form>
        </aside>

        <section class="tarjeta">
            <div class="cab">
                <h2>Mis cursos</h2>
                <div class="segmentos">
                    <button type="button" :class="{ activo: filtro === 'todos' }" @click="filtro = 'todos'">Todos ({{
                        conteo.todos }})</button>
                    <button type="button" :class="{ activo: filtro === 'abiertos' }"
                        @click="filtro = 'abiertos'">Abiertos ({{ conteo.abiertos }})</button>
                    <button type="button" :class="{ activo: filtro === 'cerrados' }"
                        @click="filtro = 'cerrados'">Cerrados ({{ conteo.cerrados }})</button>
                </div>
            </div>

            <p v-if="errorLista" class="alerta error" role="alert">{{ errorLista }}</p>
            <p v-if="!visibles.length" class="vacio">
                {{ cursos.length ? 'No hay cursos con este filtro.' :
                    'Aún no registraste cursos. Usa el panel de la izquierda.' }}
            </p>

            <div class="cursos-grid">
                <article v-for="c in visibles" :key="c.id" class="curso" :class="{ cerrado: c.cerrado }">
                    <div class="cab-curso">
                        <h3>{{ nombreMateria(c.materiaId) }}</h3>
                        <span class="badge" :class="c.cerrado ? 'b-gris' : 'b-ok'">{{ c.cerrado ? 'Cerrado' : 'Abierto'
                            }}</span>
                    </div>
                    <div class="meta">Gestión {{ c.gestion }} · {{ c.paralelo ? 'Paralelo ' + c.paralelo :
                        'Sin paralelo' }}</div>
                    <div class="meta">{{ fmt(c.fechaInicio) }} → {{ fmt(c.fechaFin) }}</div>
                    <div class="acciones">
                        <template v-if="!c.cerrado">
                            <button class="chico" @click="ir('asistencia', c)">Tomar asistencia</button>
                            <button class="chico sec" @click="ir('estudiantes', c)">Estudiantes</button>
                        </template>
                        <button class="chico sec" @click="ir('historial', c)">Historial</button>
                        <button class="chico sec" @click="ir('resumen', c)">Resumen</button>
                        <button v-if="!c.cerrado" class="chico peligro" @click="cerrar(c)">Cerrar curso</button>
                    </div>
                </article>
            </div>
        </section>
    </div>
</template>