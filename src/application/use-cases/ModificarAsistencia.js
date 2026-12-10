import { DomainError } from '../../domain/errors/DomainError.js'
import { EstadoAsistencia } from '../../domain/enums/EstadoAsistencia.js'
import { hoy } from '../../domain/fechas.js'
import { cursoPropioAbierto } from './_soporte.js'

// CU-08: corregir (RF-08, mismo día) y justificar (RF-18)
export class ModificarAsistencia {
    constructor({ asistenciaRepo, cursoRepo, estudianteRepo }) {
        Object.assign(this, { asistenciaRepo, cursoRepo, estudianteRepo })
    }

    // Ausencias del curso (más recientes primero) junto con su estudiante
    async listarAusencias({ docenteId, cursoId }) {
        await cursoPropioAbierto(this.cursoRepo, cursoId, docenteId)                  // RN-14, RN-19
        const todas = await this.asistenciaRepo.listarPorCurso(cursoId)
        const ausencias = todas.filter((a) => a.estado === EstadoAsistencia.AUSENTE)
        const ids = [...new Set(ausencias.map((a) => a.estudianteId))]
        const porId = new Map((await this.estudianteRepo.buscarPorIds(ids)).map((e) => [e.id, e]))
        return ausencias.map((asistencia) => ({ asistencia, estudiante: porId.get(asistencia.estudianteId) ?? null }))
    }

    // Registros de la sesión de hoy: los únicos que se pueden corregir (RN-18)
    async listarHoy({ docenteId, cursoId }) {
        await cursoPropioAbierto(this.cursoRepo, cursoId, docenteId)                  // RN-14, RN-19
        const delDia = await this.asistenciaRepo.listarPorSesion(cursoId, hoy())
        const porEstudiante = new Map(delDia.map((a) => [a.estudianteId, a]))
        const estudiantes = await this.estudianteRepo.buscarPorIds([...porEstudiante.keys()])
        return estudiantes.map((estudiante) => ({ estudiante, asistencia: porEstudiante.get(estudiante.id) }))
    }

    // RF-08: solo el mismo día y solo entre PRESENTE y AUSENTE
    async corregir({ docenteId, asistenciaId, estado }) {
        const asistencia = await this.asistenciaRepo.buscarPorId(asistenciaId)
        if (!asistencia) throw new DomainError('El registro de asistencia no existe')
        await cursoPropioAbierto(this.cursoRepo, asistencia.cursoId, docenteId)       // RN-14, RN-19
        if (asistencia.fecha !== hoy()) {
            throw new DomainError('Solo se puede corregir la asistencia del mismo día de su registro') // RN-18
        }
        if (asistencia.estado === EstadoAsistencia.JUSTIFICADO) throw new DomainError('Una asistencia justificada no se corrige')
        if (estado !== EstadoAsistencia.PRESENTE && estado !== EstadoAsistencia.AUSENTE) {
            throw new DomainError('La corrección solo cambia entre PRESENTE y AUSENTE')               // RN-04, RN-20
        }
        if (asistencia.estado === estado) throw new DomainError('La asistencia ya tiene ese estado')
        asistencia.cambiarEstado(estado)
        return this.asistenciaRepo.actualizar(asistencia)                             // RN-21: auditoría por trigger
    }

    async justificar({ docenteId, asistenciaId, motivo }) {
        const asistencia = await this.asistenciaRepo.buscarPorId(asistenciaId)
        if (!asistencia) throw new DomainError('El registro de asistencia no existe')
        await cursoPropioAbierto(this.cursoRepo, asistencia.cursoId, docenteId)       // RN-14, RN-19
        asistencia.justificar(motivo)                                                 // RN-20: solo AUSENTE y con motivo
        return this.asistenciaRepo.actualizar(asistencia)                             // RN-21: auditoría por trigger
    }
}