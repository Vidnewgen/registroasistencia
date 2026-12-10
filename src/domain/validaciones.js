import { DomainError } from './errors/DomainError.js'

// Formatos de los campos de texto. Los mismos patrones se usan en el dominio y en el atributo
// `pattern` de los formularios (escritos para que valgan con los flags `u` y `v`).
export const PATRONES = {
    nombre: "\\p{L}[\\p{L}\\p{M}' \\-]*",          // letras (con tildes y ñ), espacios, apóstrofo y guion
    digitos: '[0-9]+',                              // RU
    telefono: '[0-9]{7,15}',
    carnet: '[0-9]{4,10}(-[0-9A-Z]{1,3})?',          // 1234567 o 1234567-1A
    paralelo: '[A-Za-z0-9]{1,10}',
}

export const MENSAJES = {
    nombre: "Use solo letras, espacios, apóstrofo (') o guion (-)",
    digitos: 'Use solo números',
    telefono: 'El teléfono debe tener entre 7 y 15 dígitos, solo números',
    carnet: 'El carnet debe tener de 4 a 10 dígitos y, si corresponde, un complemento (ej. 1234567-1A)',
    paralelo: 'El paralelo solo admite letras y números, sin espacios',
}

const regex = Object.fromEntries(Object.entries(PATRONES).map(([k, p]) => [k, new RegExp(`^(?:${p})$`, 'u')]))

export const cumpleFormato = (tipo, valor) => regex[tipo].test(valor ?? '')

export function exigirFormato(tipo, valor, campo) {
    if (!cumpleFormato(tipo, valor)) throw new DomainError(campo ? `${campo}: ${MENSAJES[tipo].charAt(0).toLowerCase()}${MENSAJES[tipo].slice(1)}` : MENSAJES[tipo])
}
