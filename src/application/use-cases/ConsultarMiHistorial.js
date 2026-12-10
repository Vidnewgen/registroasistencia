import { DomainError } from '../../domain/errors/DomainError.js'
import { MINIMO_POR_DEFECTO } from './CalcularPorcentaje.js'

export class ConsultarMiHistorial {
    constructor({ auth, estudianteRepo, inscripcionRepo, cursoRepo, asistenciaRepo, calcularPorcentaje }) {
        Object.assign(this, { auth, estudianteRepo, inscripcionRepo, cursoRepo, asistenciaRepo, calcularPorcentaje })
    }

    // Estudiante vinculado a la cuenta con sesión iniciada (RN-17, RN-23)
    async _estudiante() {
        const u = await this.auth.usuarioActual()
        if (!u) throw new DomainError('Debe iniciar sesión')
        if (u.rol !== 'estudiante') throw new DomainError('Esta consulta es solo para Estudiantes')
        const estudiante = await this.estudianteRepo.buscarPorUsuarioId(u.id)
        if (!estudiante) throw new DomainError('Su cuenta no está vinculada a un estudiante registrado')
        return estudiante
    }

    // Cursos en los que está inscrito (activa o retirado)
    async misCursos() {
        const estudiante = await this._estudiante()
        const inscripciones = await this.inscripcionRepo.listarPorEstudiante(estudiante.id)
        const cursos = await this.cursoRepo.listarPorIds(inscripciones.map((i) => i.cursoId))
        const porId = new Map(cursos.map((c) => [c.id, c]))
        const lista = inscripciones
            .map((inscripcion) => ({ curso: porId.get(inscripcion.cursoId), inscripcion }))
            .filter((x) => x.curso)
        return { estudiante, cursos: lista }
    }

    // Sus registros en un curso, más recientes primero, con porcentaje y nivel
    async miHistorial({ cursoId, minimo = MINIMO_POR_DEFECTO }) {
        const estudiante = await this._estudiante()
        if (!(await this.inscripcionRepo.buscar(estudiante.id, cursoId))) {
            throw new DomainError('No está inscrito en ese curso')                                 // RN-23
        }
        const registros = await this.asistenciaRepo.listarPorEstudiante(estudiante.id, cursoId, {})
        const resultado = await this.calcularPorcentaje.ejecutar({ cursoId, estudianteId: estudiante.id, minimo })
        return { registros: [...registros].sort((a, b) => b.fecha.localeCompare(a.fecha)), resultado }  // RN-08
    }
}