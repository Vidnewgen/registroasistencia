<script setup>
import { ref, computed, onMounted } from 'vue'
import { RouterLink, RouterView, useRouter, useRoute } from 'vue-router'
import { auth, casosDeUso } from './infrastructure/container.js'

const router = useRouter()
const route = useRoute()
const usuario = ref(null)
const inicio = computed(() =>
  usuario.value?.rol === 'estudiante' ? '/mis-cursos' : usuario.value ? '/cursos' : '/login')
const enLogin = computed(() => ['login', 'registro'].includes(route.name))
const inicial = computed(() => (usuario.value?.nombre || usuario.value?.correo || '?').charAt(0).toUpperCase())

onMounted(async () => {
  usuario.value = await auth.usuarioActual()
  auth.alCambiarSesion(async () => { usuario.value = await auth.usuarioActual() })
})
async function salir() {
  await casosDeUso.gestionarCuenta.cerrarSesion()
  usuario.value = null
  router.push({ name: 'login' })
}
</script>

<template>
  <header class="barra">
    <RouterLink class="marca" :to="inicio">
      <span class="logo">✓</span> Control de Asistencia
    </RouterLink>

    <template v-if="!enLogin && usuario?.rol === 'docente'">
      <RouterLink class="enlace" to="/cursos">Cursos</RouterLink>
      <RouterLink class="enlace" to="/estudiantes">Estudiantes</RouterLink>
      <RouterLink class="enlace" to="/asistencia">Asistencia</RouterLink>
      <RouterLink class="enlace" to="/historial">Historial</RouterLink>
      <RouterLink class="enlace" to="/resumen">Resumen</RouterLink>
    </template>
    <nav v-else-if="!enLogin && usuario?.rol === 'estudiante'" class="enlaces">
      <RouterLink class="enlace" to="/mis-cursos">Mis cursos</RouterLink>
    </nav>
    <span class="esp"></span>

    <span v-if="enLogin" class="lema">Sistema de control de asistencia</span>
    <div v-else-if="usuario" class="usuario">
      <RouterLink class="perfil-enlace" to="/perfil" title="Mi perfil">
        <span class="avatar">{{ inicial }}</span>
        <span class="nombre-usuario">{{ usuario.nombre || usuario.correo }}</span>
      </RouterLink>
      <button class="salir" @click="salir">Salir</button>
    </div>
  </header>

  <main :class="{ completo: enLogin }">
    <RouterView />
  </main>
</template>