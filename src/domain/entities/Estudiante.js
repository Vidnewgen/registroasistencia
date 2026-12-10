import { DomainError } from '../errors/DomainError.js'
import { normalizarCarnet } from '../texto.js'
import { exigirFormato } from '../validaciones.js'
const limpiar = (v) => (v ?? '').toString().trim().replace(/\s+/g, ' ')

export class Estudiante {
    constructor({ id = null, codigo, nombres, apellidoPaterno, apellidoMaterno = null, usuarioId = null }) {
        this.id = id
        this.codigo = normalizarCarnet(codigo)                    // carnet de identidad
        this.nombres = limpiar(nombres)
        this.apellidoPaterno = limpiar(apellidoPaterno)
        this.apellidoMaterno = limpiar(apellidoMaterno) || null
        this.usuarioId = usuarioId
        if (!this.codigo) throw new DomainError('El carnet de identidad es obligatorio')                       // RN-01
        if (!this.nombres || !this.apellidoPaterno) throw new DomainError('Nombres y apellido paterno son obligatorios') // RN-02
    }
    // Formato de los datos nuevos o editados (no se aplica al leer registros antiguos)
    validarNombres() {
        exigirFormato('nombre', this.nombres, 'Nombres')
        exigirFormato('nombre', this.apellidoPaterno, 'Apellido paterno')
        if (this.apellidoMaterno) exigirFormato('nombre', this.apellidoMaterno, 'Apellido materno')
        return this
    }
    validarCarnet() {
        exigirFormato('carnet', this.codigo)
        return this
    }
    get apellidos() { return [this.apellidoPaterno, this.apellidoMaterno].filter(Boolean).join(' ') }
    get nombreCompleto() { return `${this.apellidos} ${this.nombres}` }
}