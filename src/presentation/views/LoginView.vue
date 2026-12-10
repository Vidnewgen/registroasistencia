<script setup>
import { ref } from 'vue'
import { RouterLink, useRoute, useRouter } from 'vue-router'
import { casosDeUso } from '../../infrastructure/container.js'

const router = useRouter()
const route = useRoute()
const f = ref({ correo: '', password: '' })
const error = ref('')
const exito = ref(route.query.creada ? 'Cuenta creada. Revise su correo para confirmarla.' : '')
const cargando = ref(false)
const verPass = ref(false)

async function enviar() {
    if (cargando.value) return
    error.value = exito.value = ''
    cargando.value = true
    try {
        await casosDeUso.gestionarCuenta.iniciarSesion(f.value.correo.trim().toLowerCase(), f.value.password)
        router.push({ name: 'cursos' })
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
                <h1>Bienvenido</h1>
                <p>Ingresa con tu correo y contraseña</p>
            </header>

            <form @submit.prevent="enviar">
                <fieldset :disabled="cargando">
                    <label class="req" for="correo">Correo</label>
                    <input id="correo" v-model="f.correo" type="email" required maxlength="120" autocomplete="username"
                        placeholder="nombre@correo.com" />

                    <label class="req" for="password">Contraseña</label>
                    <div class="campo-pass">
                        <input id="password" v-model="f.password" :type="verPass ? 'text' : 'password'" required
                            maxlength="72" autocomplete="current-password" />
                        <button type="button" @click="verPass = !verPass">{{ verPass ? 'Ocultar' : 'Ver' }}</button>
                    </div>

                    <p v-if="error" class="alerta error" role="alert">{{ error }}</p>
                    <p v-if="exito" class="alerta exito" role="status">{{ exito }}</p>

                    <button class="bloque" type="submit">{{ cargando ? 'Procesando…' : 'Ingresar' }}</button>
                </fieldset>
                <p class="nota">Los campos con * son obligatorios.</p>
                <p class="enlace-pie">¿No tienes cuenta? <RouterLink :to="{ name: 'registro' }">Crear cuenta
                    </RouterLink>
                </p>
            </form>
        </div>
    </div>
</template>