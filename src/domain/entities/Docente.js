import { DomainError } from '../errors/DomainError.js'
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
}