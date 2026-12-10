import { DomainError } from '../errors/DomainError.js'
import { esFechaValida } from '../fechas.js'
import { exigirFormato } from '../validaciones.js'
const limpiar = (v) => (v ?? '').toString().trim()

export class Curso {
    constructor({ id = null, materiaId, docenteId, paralelo = null, gestion, fechaInicio, fechaFin, cerrado = false }) {
        if (!materiaId) throw new DomainError('Elija una materia del catálogo')                       // RN-13
        if (!docenteId) throw new DomainError('El curso debe tener un Docente')
        if (!limpiar(gestion)) throw new DomainError('La gestión es obligatoria')
        if (!esFechaValida(fechaInicio) || !esFechaValida(fechaFin)) throw new DomainError('Las fechas de inicio y fin son obligatorias y válidas')
        if (fechaFin < fechaInicio) throw new DomainError('La fecha de fin no puede ser anterior a la de inicio')
        Object.assign(this, { id, materiaId, docenteId, gestion: limpiar(gestion), fechaInicio, fechaFin, cerrado })
        this.paralelo = limpiar(paralelo) || null
    }
    validarParalelo() {
        if (this.paralelo) exigirFormato('paralelo', this.paralelo)
        return this
    }
    estaVigente(fecha) { return fecha >= this.fechaInicio && fecha <= this.fechaFin }               // RN-06
    esPropietario(docenteId) { return this.docenteId === docenteId }                                // RN-14
    cerrar() {
        if (this.cerrado) throw new DomainError('El curso ya está cerrado')
        this.cerrado = true
    }
}