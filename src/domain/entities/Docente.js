import { DomainError } from '../errors/DomainError.js'
import { exigirFormato } from '../validaciones.js'
const limpiar = (v) => (v ?? '').toString().trim()

export class Docente {
    constructor({ id = null, nombre, ru, telefono = null, correo }) {
        this.id = id
        this.nombre = limpiar(nombre)
        this.ru = limpiar(ru)
        this.telefono = limpiar(telefono) || null
        this.correo = limpiar(correo)
        if (!this.nombre || !this.ru || !this.correo) throw new DomainError('Nombre, RU y correo son obligatorios') // RN-22
        if (!/^\S+@\S+\.\S+$/.test(this.correo)) throw new DomainError('El correo no es válido')
    }
    // Formato de los datos nuevos o editados (no se aplica al leer registros antiguos)
    validarFormato() {
        exigirFormato('nombre', this.nombre, 'Nombre')
        exigirFormato('digitos', this.ru, 'RU')
        if (this.telefono) exigirFormato('telefono', this.telefono)
        return this
    }
}