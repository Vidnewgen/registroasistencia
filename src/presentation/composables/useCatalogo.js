import { ref } from 'vue'
import { casosDeUso } from '../../infrastructure/container.js'

const catalogo = ref([])
let promesa = null

export function useCatalogo() {
    const cargar = () => {
        promesa ??= casosDeUso.registrarCurso
            .listarCatalogo()
            .then((m) => { catalogo.value = m })
            .catch((e) => { promesa = null; throw e })
        return promesa
    }
    const materia = (id) => catalogo.value.find((m) => m.id === id)
    const etiqueta = (c) =>
        `${materia(c.materiaId)?.nombre ?? 'Materia'} · ${c.gestion}${c.paralelo ? ' · Paralelo ' + c.paralelo : ''}`
    return { catalogo, cargar, materia, etiqueta }
}

// Curso que viene del botón "Ingresar" (?curso=id) o el único disponible
export function cursoInicial(cursos, queryCurso) {
    const porQuery = cursos.find((c) => String(c.id) === String(queryCurso ?? ''))
    return porQuery ?? (cursos.length === 1 ? cursos[0] : null)
}