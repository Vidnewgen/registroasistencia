<script setup>
import { ref, computed, watch, onMounted } from 'vue'
import { useRoute } from 'vue-router'
import { auth, casosDeUso } from '../../infrastructure/container.js'
import { useCatalogo, cursoInicial } from '../composables/useCatalogo.js'

const route = useRoute()
const { cargar: cargarCatalogo, etiqueta } = useCatalogo()

const cursos = ref([])
const cursoId = ref('')
const inscritos = ref([])
const buscar = ref('')
const vacio = () => ({ codigo: '', nombres: '', apellidoPaterno: '', apellidoMaterno: '' })
const f = ref(vacio())
const formKey = ref(0)
const existente = ref(null) // estudiante ya registrado con ese carnet
const buscado = ref(false)
const guardando = ref(false)
const error = ref('')
const exito = ref('')
const errorLista = ref('')
const exitoLista = ref('')
const editando = ref(null) // id del estudiante cuyos datos se están corrigiendo
const edicion = ref({ nombres: '', apellidoPaterno: '', apellidoMaterno: '' })
const procesando = ref(false)

const filtrados = computed(() => casosDeUso.buscarEstudiantes.filtrar(inscritos.value, buscar.value)) // RF-11

async function refrescar() {
    inscritos.value = cursoId.value ? await casosDeUso.consultarHistorial.estudiantesDelCurso(cursoId.value) : []
}

async function listar() {
    error.value = exito.value = errorLista.value = exitoLista.value = ''
    buscar.value = ''
    editando.value = null
    try { await refrescar() } catch (e) { error.value = e.message }
}

/* ---------- Corregir datos (RF-17) ---------- */
function abrirEdicion(e) {
    errorLista.value = exitoLista.value = ''
    editando.value = e.id
    edicion.value = { nombres: e.nombres, apellidoPaterno: e.apellidoPaterno, apellidoMaterno: e.apellidoMaterno ?? '' }
}
function cancelarEdicion() { editando.value = null }

async function guardarEdicion(e) {
    if (procesando.value) return
    errorLista.value = exitoLista.value = ''
    procesando.value = true
    try {
        const u = await auth.usuarioActual()
        await casosDeUso.corregirEstudiante.ejecutar({ docenteId: u.id, estudianteId: e.id, ...edicion.value })
        exitoLista.value = `Datos del CI ${e.codigo} corregidos`
        editando.value = null
        await refrescar()
    } catch (err) { errorLista.value = err.message } finally { procesando.value = false }
}

/* ---------- Retirar del curso (RF-07, baja lógica) ---------- */
async function retirar(e) {
    if (procesando.value) return
    if (!window.confirm(`¿Retirar a ${e.nombreCompleto} de este curso?\nSu historial de asistencia se conserva.`)) return
    errorLista.value = exitoLista.value = ''
    procesando.value = true
    try {
        const u = await auth.usuarioActual()
        await casosDeUso.retirarEstudiante.ejecutar({ docenteId: u.id, cursoId: cursoId.value, estudianteId: e.id })
        exitoLista.value = `${e.nombreCompleto} fue retirado del curso`
        await refrescar()
    } catch (err) { errorLista.value = err.message } finally { procesando.value = false }
}

// Al salir del campo carnet: si ya existe, se autocompletan sus datos (solo lectura); si no, es un estudiante nuevo
async function buscarCarnet() {
    if (!f.value.codigo.trim() || buscado.value) return
    try {
        const e = await casosDeUso.registrarEstudiante.buscarPorCarnet(f.value.codigo)
        existente.value = e
        buscado.value = true
        if (e) {
            f.value.nombres = e.nombres
            f.value.apellidoPaterno = e.apellidoPaterno
            f.value.apellidoMaterno = e.apellidoMaterno ?? ''
        }
    } catch (err) { error.value = err.message }
}

watch(() => f.value.codigo, () => {
    if (existente.value) {
        f.value.nombres = f.value.apellidoPaterno = f.value.apellidoMaterno = ''
    }
    existente.value = null
    buscado.value = false
})

async function registrar() {
    if (guardando.value) return
    error.value = exito.value = ''
    guardando.value = true
    try {
        const u = await auth.usuarioActual()
        await casosDeUso.registrarEstudiante.ejecutar({ docenteId: u.id, cursoId: cursoId.value, ...f.value })
        exito.value = existente.value ? 'Estudiante existente inscrito en el curso' : 'Estudiante nuevo registrado e inscrito'
        f.value = vacio()
        formKey.value++ // vuelve a montar el formulario: sin campos en rojo
        await refrescar()
    } catch (e) { error.value = e.message } finally { guardando.value = false }
}

watch(cursoId, listar)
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
                <h2>Curso</h2>
                <label class="req" for="curso">Seleccionar curso</label>
                <select id="curso" v-model="cursoId">
                    <option value="" disabled>— Elija un curso —</option>
                    <option v-for="c in cursos" :key="c.id" :value="c.id">{{ etiqueta(c) }}</option>
                </select>
                <p v-if="!cursos.length" class="sub" style="margin-top:.75rem">No tienes cursos abiertos. Registra uno
                    en Cursos.</p>
            </div>

            <form class="tarjeta" :key="formKey" @submit.prevent="registrar">
                <h2>Registrar estudiante</h2>
                <p class="sub">{{ cursoId ? 'Se inscribirá en el curso seleccionado.' : 'Primero elige un curso.' }}</p>
                <fieldset :disabled="!cursoId || guardando">
                    <label class="req" for="ci">Carnet de identidad (CI)</label>
                    <input id="ci" v-model="f.codigo" v-filtro="'carnet'" required maxlength="14" placeholder="Ej. 1234567-1A"
                        autocomplete="off" @blur="buscarCarnet" />
                    <small class="ayuda">Identifica de forma única al estudiante en todo el sistema.</small>
                    <p v-if="existente" class="alerta info" role="status">Estudiante ya registrado: se inscribirá en
                        este curso.</p>
                    <p v-else-if="buscado" class="alerta info" role="status">Carnet nuevo: complete los datos para
                        registrarlo.</p>

                    <label class="req" for="nombres">Nombres</label>
                    <input id="nombres" v-model.trim="f.nombres" v-filtro="'nombre'" required maxlength="80" :readonly="!!existente" />

                    <div class="fila">
                        <div>
                            <label class="req" for="paterno">Apellido paterno</label>
                            <input id="paterno" v-model.trim="f.apellidoPaterno" v-filtro="'nombre'" required maxlength="60"
                                :readonly="!!existente" />
                        </div>
                        <div>
                            <label for="materno">Apellido materno (opcional)</label>
                            <input id="materno" v-model.trim="f.apellidoMaterno" v-filtro="'nombre'" maxlength="60"
                                :readonly="!!existente" />
                        </div>
                    </div>

                    <p v-if="error" class="alerta error" role="alert">{{ error }}</p>
                    <p v-if="exito" class="alerta exito" role="status">{{ exito }}</p>
                    <button class="bloque" type="submit">{{ guardando ? 'Registrando…' :
                        existente ? 'Inscribir en el curso' : 'Registrar' }}</button>
                </fieldset>
            </form>
        </aside>

        <section class="tarjeta">
            <div class="cab">
                <h2>Estudiantes inscritos <span v-if="cursoId" class="badge b-gris">{{ inscritos.length }}</span></h2>
                <input v-if="cursoId && inscritos.length" v-model="buscar" type="search"
                    placeholder="Buscar por CI o nombre" style="max-width:260px" aria-label="Buscar estudiante" />
            </div>

            <p v-if="errorLista" class="alerta error" role="alert">{{ errorLista }}</p>
            <p v-if="exitoLista" class="alerta exito" role="status">{{ exitoLista }}</p>

            <p v-if="!cursoId" class="vacio">Selecciona un curso para ver a sus estudiantes.</p>
            <p v-else-if="!inscritos.length" class="vacio">Este curso aún no tiene estudiantes inscritos.</p>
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
                        <template v-for="e in filtrados" :key="e.id">
                            <tr>
                                <td>{{ e.codigo }}</td>
                                <td>{{ e.nombreCompleto }}</td>
                                <td class="acciones">
                                    <button class="sec chico" :disabled="procesando"
                                        @click="abrirEdicion(e)">Editar</button>
                                    <button class="peligro chico" :disabled="procesando"
                                        @click="retirar(e)">Retirar</button>
                                </td>
                            </tr>
                            <tr v-if="editando === e.id" class="fila-form">
                                <td colspan="3">
                                    <form @submit.prevent="guardarEdicion(e)">
                                        <p class="sub">Corregir datos · el CI ({{ e.codigo }}) no se modifica.</p>
                                        <div class="fila">
                                            <div>
                                                <label class="req" :for="'n-' + e.id">Nombres</label>
                                                <input :id="'n-' + e.id" v-model.trim="edicion.nombres" v-filtro="'nombre'" required
                                                    maxlength="80" />
                                            </div>
                                            <div>
                                                <label class="req" :for="'p-' + e.id">Apellido paterno</label>
                                                <input :id="'p-' + e.id" v-model.trim="edicion.apellidoPaterno" v-filtro="'nombre'" required
                                                    maxlength="60" />
                                            </div>
                                            <div>
                                                <label :for="'m-' + e.id">Apellido materno (opcional)</label>
                                                <input :id="'m-' + e.id" v-model.trim="edicion.apellidoMaterno" v-filtro="'nombre'"
                                                    maxlength="60" />
                                            </div>
                                        </div>
                                        <div class="botones">
                                            <button type="button" class="sec chico" :disabled="procesando"
                                                @click="cancelarEdicion">Cancelar</button>
                                            <button type="submit" class="ok chico" :disabled="procesando">{{ procesando
                                                ?
                                                'Guardando…' : 'Guardar cambios' }}</button>
                                        </div>
                                    </form>
                                </td>
                            </tr>
                        </template>
                    </tbody>
                </table>
            </div>
        </section>
    </div>
</template>