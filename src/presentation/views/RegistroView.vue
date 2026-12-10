<script setup>
import { ref, computed } from 'vue'
import { RouterLink, useRouter } from 'vue-router'
import { casosDeUso } from '../../infrastructure/container.js'

const router = useRouter()
const modo = ref('docente') // docente | estudiante
const vacio = () => ({ correo: '', password: '', nombre: '', ru: '', telefono: '', codigo: '' })
const f = ref(vacio())
const error = ref('')
const cargando = ref(false)
const verPass = ref(false)

const titulo = computed(() => (modo.value === 'docente' ? 'Cuenta de Docente' : 'Cuenta de Estudiante'))
const subtitulo = computed(() =>
    modo.value === 'docente' ? 'Completa tus datos para registrarte' : 'Usa el carnet que registró tu Docente')

function cambiar(m) {
    modo.value = m
    error.value = ''
    f.value.password = ''
    verPass.value = false
}

async function enviar() {
    if (cargando.value) return
    error.value = ''
    cargando.value = true
    try {
        const g = casosDeUso.gestionarCuenta
        const datos = { ...f.value, correo: f.value.correo.trim().toLowerCase() }
        const r = modo.value === 'docente' ? await g.crearCuentaDocente(datos) : await g.crearCuentaEstudiante(datos)
        if (r.requiereConfirmacion) {
            router.push({ name: 'login', query: { creada: 1 } })
        } else {
            await g.iniciarSesion(datos.correo, datos.password)
            router.push({ name: 'cursos' })
        }
    } catch (e) {
        error.value = e.message
    } finally {
        cargando.value = false
    }
}
</script>

<template>
    <div class="login-fondo">
        <div class="login">
            <header>
                <h1>{{ titulo }}</h1>
                <p>{{ subtitulo }}</p>
            </header>

            <div class="pestanas">
                <button type="button" :class="{ activo: modo === 'docente' }" @click="cambiar('docente')">Soy
                    Docente</button>
                <button type="button" :class="{ activo: modo === 'estudiante' }" @click="cambiar('estudiante')">Soy
                    Estudiante</button>
            </div>

            <form @submit.prevent="enviar">
                <fieldset :disabled="cargando">
                    <template v-if="modo === 'docente'">
                        <label class="req" for="nombre">Nombre completo</label>
                        <input id="nombre" v-model.trim="f.nombre" v-filtro="'nombre'" required maxlength="100" autocomplete="name" />
                        <div class="fila">
                            <div>
                                <label class="req" for="ru">RU</label>
                                <input id="ru" v-model.trim="f.ru" v-filtro="'digitos'" required maxlength="30" />
                            </div>
                            <div>
                                <label for="telefono">Teléfono</label>
                                <input id="telefono" v-model.trim="f.telefono" v-filtro="'telefono'" type="tel" maxlength="15"
                                    placeholder="Opcional" autocomplete="tel" />
                            </div>
                        </div>
                    </template>

                    <template v-else>
                        <label class="req" for="codigo">Carnet de identidad (CI)</label>
                        <input id="codigo" v-model.trim="f.codigo" v-filtro="'carnet'" required maxlength="14" placeholder="Ej. 1234567-1A"
                            autocomplete="off" />
                    </template>

                    <label class="req" for="correo">Correo</label>
                    <input id="correo" v-model="f.correo" type="email" required maxlength="120" autocomplete="username"
                        placeholder="nombre@correo.com" />

                    <label class="req" for="password">Contraseña</label>
                    <div class="campo-pass">
                        <input id="password" v-model="f.password" :type="verPass ? 'text' : 'password'" required
                            maxlength="72" minlength="6" autocomplete="new-password" />
                        <button type="button" @click="verPass = !verPass">{{ verPass ? 'Ocultar' : 'Ver' }}</button>
                    </div>
                    <small class="ayuda">Mínimo 6 caracteres.</small>

                    <p v-if="error" class="alerta error" role="alert">{{ error }}</p>

                    <button class="bloque" type="submit">{{ cargando ? 'Procesando…' : 'Crear cuenta' }}</button>
                </fieldset>
                <p class="nota">Los campos con * son obligatorios.</p>
                <p class="enlace-pie">¿Ya tienes cuenta? <RouterLink :to="{ name: 'login' }">Ingresar</RouterLink>
                </p>
            </form>
        </div>
    </div>
</template>