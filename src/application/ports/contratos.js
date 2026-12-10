const noImpl = () => { throw new Error('Método no implementado') }

export class EstudianteRepository {
    async guardar(estudiante) { noImpl() }
    async buscarPorId(id) { noImpl() }
    async buscarPorIds(ids) { noImpl() }
    async buscarPorCodigo(codigo) { noImpl() }
    async buscarTexto(texto) { noImpl() }
    async actualizar(estudiante) { noImpl() }
    async buscarPorUsuarioId(usuarioId) { noImpl() }
}
export class AsistenciaRepository {
    async guardar(asistencia) { noImpl() }
    async actualizar(asistencia) { noImpl() }
    async buscarPorId(id) { noImpl() }
    async existe(estudianteId, cursoId, fecha) { noImpl() }
    async listarPorEstudiante(estudianteId, cursoId, filtro) { noImpl() }
    async listarPorSesion(cursoId, fecha) { noImpl() }
    async listarPorCurso(cursoId) { noImpl() }
}
export class MateriaRepository {
    async listar() { noImpl() }
    async buscarPorId(id) { noImpl() }
}
export class CursoRepository {
    async guardar(curso) { noImpl() }
    async actualizar(curso) { noImpl() }
    async buscarPorId(id) { noImpl() }
    async listarPorDocente(docenteId) { noImpl() }
    async listarVisibles() { noImpl() }
    async existeDuplicado(curso) { noImpl() }
    async listarPorIds(ids) { noImpl() }
}
export class InscripcionRepository {
    async guardar(inscripcion) { noImpl() }
    async actualizar(inscripcion) { noImpl() }
    async buscar(estudianteId, cursoId) { noImpl() }
    async listarActivasPorCurso(cursoId) { noImpl() }
    async listarPorEstudiante(estudianteId) { noImpl() }
}
export class DocenteRepository {
    async buscarPorId(id) { noImpl() }
    async actualizar(docente) { noImpl() }
}
export class AutenticacionService {
    async registrarDocente(datos) { noImpl() }
    async registrarEstudiante(datos) { noImpl() }
    async iniciarSesion(correo, password) { noImpl() }
    async cerrarSesion() { noImpl() }
    async usuarioActual() { noImpl() }
    async cambiarPassword(nueva) { noImpl() }
    async actualizarDatos(datos) { noImpl() }
    async cambiarCorreo(correo) { noImpl() }
    alCambiarSesion(callback) { noImpl() }
}