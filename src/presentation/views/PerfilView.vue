<script setup>
import { ref, computed, onMounted } from 'vue'
import { casosDeUso } from '../../infrastructure/container.js'

const perfil = casosDeUso.gestionarPerfil

const usuario = ref(null)
const esDocente = computed(() => usuario.value?.rol === 'docente')
const errorCarga = ref('')

// Datos personales (Docente)
const f = ref({ nombre: '', ru: '', telefono: '', correo: '' })
const guardando = ref(false)
const errorDatos = ref('')
const exitoDatos = ref('')
const infoDatos = ref('')
const claveDatos = ref(0)

// Contraseña
const p = ref({ nueva: '', confirmacion: '' })
const verPass = ref(false)
const cambiando = ref(false)
const errorPass = ref('')
const exitoPass = ref('')
const clavePass = ref(0)

async function guardarDatos() {
    if (guardando.value) return
    errorDatos.value = exitoDatos.value = infoDatos.value = ''
    guardando.value = true
    try {
        const r = await perfil.actualizarDatos({ ...f.value })
        f.value = { nombre: r.docente.nombre, ru: r.docente.ru, telefono: r.docente.telefono ?? '', correo: usuario.value.correo }
        exitoDatos.value = 'Datos guardados.'
        if (r.correoPendiente) {
            infoDatos.value = `Enviamos un enlace de confirmación a ${r.correoPendiente}. Hasta confirmarlo seguirás ingresando con ${usuario.value.correo}.`
        }
        claveDatos.value++
    } catch (e) {
        errorDatos.value = e.message
    } finally {
        guardando.value = false
    }
}

async function cambiarPassword() {
    if (cambiando.value) return
    errorPass.value = exitoPass.value = ''
    cambiando.value = true
    try {
        await perfil.cambiarPassword({ ...p.value })
        p.value = { nueva: '', confirmacion: '' }
        verPass.value = false
        exitoPass.value = 'Contraseña actualizada.'
        clavePass.value++
    } catch (e) {
        errorPass.value = e.message
    } finally {
        cambiando.value = false
    }
}

onMounted(async () => {
    try {
        const r = await perfil.obtener()
        usuario.value = r.usuario
        if (r.usuario.rol === 'docente') {
            if (!r.docente) throw new Error('No se encontró su perfil de Docente')
            f.value = { nombre: r.docente.nombre, ru: r.docente.ru, telefono: r.docente.telefono ?? '', correo: r.usuario.correo }
        }
    } catch (e) {
        errorCarga.value = e.message
    }
})
</script>

<template>
    <div class="perfil">
        <p v-if="errorCarga" class="alerta error" role="alert">{{ errorCarga }}</p>

        <template v-if="usuario">
            <section class="tarjeta">
                <h2>{{ esDocente ? 'Datos personales' : 'Mi cuenta' }}</h2>

                <form v-if="esDocente" :key="claveDatos" @submit.prevent="guardarDatos">
                    <p class="sub">Los campos con * son obligatorios.</p>
                    <fieldset :disabled="guardando">
                        <label class="req" for="nombre">Nombre completo</label>
                        <input id="nombre" v-model.trim="f.nombre" v-filtro="'nombre'" required maxlength="100" autocomplete="name" />
                        <div class="fila">
                            <div>
                                <label class="req" for="ru">RU</label>
                                <input id="ru" v-model.trim="f.ru" v-filtro="'digitos'" required maxlength="30" />
                            </div>
                            <div>
                                <label for="telefono">Teléfono (opcional)</label>
                                <input id="telefono" v-model.trim="f.telefono" v-filtro="'telefono'" type="tel" maxlength="15"
                                    autocomplete="tel" />
                            </div>
                        </div>
                        <label class="req" for="correo">Correo</label>
                        <input id="correo" v-model="f.correo" type="email" required maxlength="120"
                            autocomplete="username" />

                        <p v-if="errorDatos" class="alerta error" role="alert">{{ errorDatos }}</p>
                        <p v-if="exitoDatos" class="alerta exito" role="status">{{ exitoDatos }}</p>
                        <p v-if="infoDatos" class="alerta info" role="status">{{ infoDatos }}</p>

                        <button class="bloque" type="submit">{{ guardando ? 'Guardando…' : 'Guardar cambios' }}</button>
                    </fieldset>
                </form>

                <template v-else>
                    <label for="correo-lectura">Correo</label>
                    <input id="correo-lectura" :value="usuario.correo" readonly />
                    <p class="ayuda">Tu nombre y carnet los registra tu Docente.</p>
                </template>
            </section>

            <section class="tarjeta">
                <h2>Cambiar contraseña</h2>
                <form :key="clavePass" @submit.prevent="cambiarPassword">
                    <fieldset :disabled="cambiando">
                        <label class="req" for="nueva">Nueva contraseña</label>
                        <div class="campo-pass">
                            <input id="nueva" v-model="p.nueva" :type="verPass ? 'text' : 'password'" required
                                minlength="6" maxlength="72" autocomplete="new-password" />
                            <button type="button" @click="verPass = !verPass">{{ verPass ? 'Ocultar' : 'Ver' }}</button>
                        </div>
                        <small class="ayuda">Mínimo 6 caracteres.</small>

                        <label class="req" for="confirmacion">Confirmar contraseña</label>
                        <input id="confirmacion" v-model="p.confirmacion" :type="verPass ? 'text' : 'password'" required
                            minlength="6" maxlength="72" autocomplete="new-password" />

                        <p v-if="errorPass" class="alerta error" role="alert">{{ errorPass }}</p>
                        <p v-if="exitoPass" class="alerta exito" role="status">{{ exitoPass }}</p>

                        <button class="bloque" type="submit">{{ cambiando ? 'Guardando…' : 'Cambiar contraseña'
                        }}</button>
                    </fieldset>
                </form>
            </section>
        </template>
    </div>
</template>