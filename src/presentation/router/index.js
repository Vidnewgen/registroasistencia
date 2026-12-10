import { createRouter, createWebHistory } from 'vue-router'
import { auth } from '../../infrastructure/container.js'

const HOME = { docente: 'cursos', estudiante: 'mis-cursos' }

const router = createRouter({
    history: createWebHistory(),
    routes: [
        { path: '/', redirect: '/cursos' },
        { path: '/login', name: 'login', component: () => import('../views/LoginView.vue'), meta: { publica: true } },
        { path: '/registro', name: 'registro', component: () => import('../views/RegistroView.vue'), meta: { publica: true } },
        { path: '/cursos', name: 'cursos', component: () => import('../views/CursosView.vue'), meta: { rol: 'docente' } },
        { path: '/estudiantes', name: 'estudiantes', component: () => import('../views/EstudiantesView.vue'), meta: { rol: 'docente' } },
        { path: '/asistencia', name: 'asistencia', component: () => import('../views/AsistenciaView.vue'), meta: { rol: 'docente' } },
        { path: '/historial', name: 'historial', component: () => import('../views/HistorialView.vue'), meta: { rol: 'docente' } },
        { path: '/mis-cursos', name: 'mis-cursos', component: () => import('../views/MisCursosView.vue'), meta: { rol: 'estudiante' } },
        { path: '/mi-historial', name: 'mi-historial', component: () => import('../views/MiHistorialView.vue'), meta: { rol: 'estudiante' } },
        { path: '/perfil', name: 'perfil', component: () => import('../views/PerfilView.vue') },
        { path: '/resumen', name: 'resumen', component: () => import('../views/ResumenView.vue'), meta: { rol: 'docente' } },
    ],
})

router.beforeEach(async (to) => {
    const usuario = await auth.usuarioActual()                                   // RN-17
    const home = HOME[usuario?.rol]
    if (to.meta.publica) return home ? { name: home } : true
    if (!home) return { name: 'login' }
    if (to.meta.rol && usuario.rol !== to.meta.rol) return { name: home }
    return true
})

export default router