export class ResumenAsistencia {
    constructor({ estudiante, porcentaje, nivel, sinDatos, presentes = 0, ausentes = 0, justificados = 0, computables = 0 }) {
        Object.assign(this, { estudiante, porcentaje, nivel, sinDatos, presentes, ausentes, justificados, computables })
    }
}