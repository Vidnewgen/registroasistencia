import { SupabaseEstudianteRepository } from './repositories/SupabaseEstudianteRepository.js'
import { SupabaseAsistenciaRepository } from './repositories/SupabaseAsistenciaRepository.js'
import { SupabaseMateriaRepository } from './repositories/SupabaseMateriaRepository.js'
import { SupabaseCursoRepository } from './repositories/SupabaseCursoRepository.js'
import { SupabaseInscripcionRepository } from './repositories/SupabaseInscripcionRepository.js'
import { SupabaseAutenticacionService } from './auth/SupabaseAutenticacionService.js'

import { RegistrarEstudiante } from '../application/use-cases/RegistrarEstudiante.js'
import { RegistrarAsistencia } from '../application/use-cases/RegistrarAsistencia.js'
import { ConsultarHistorial } from '../application/use-cases/ConsultarHistorial.js'
import { CalcularPorcentaje } from '../application/use-cases/CalcularPorcentaje.js'
import { RegistrarCurso } from '../application/use-cases/RegistrarCurso.js'
import { GestionarCuenta } from '../application/use-cases/GestionarCuenta.js'
import { CerrarCurso } from '../application/use-cases/CerrarCurso.js'
import { ModificarAsistencia } from '../application/use-cases/ModificarAsistencia.js'
import { ConsultarMiHistorial } from '../application/use-cases/ConsultarMiHistorial.js'
import { SupabaseDocenteRepository } from './repositories/SupabaseDocenteRepository.js'
import { GestionarPerfil } from '../application/use-cases/GestionarPerfil.js'
import { RetirarEstudiante } from '../application/use-cases/RetirarEstudiante.js'
import { CorregirEstudiante } from '../application/use-cases/CorregirEstudiante.js'
import { BuscarEstudiantes } from '../application/use-cases/BuscarEstudiantes.js'
import { ConsultarResumen } from '../application/use-cases/ConsultarResumen.js'
import { ConsultarGraficos } from '../application/use-cases/ConsultarGraficos.js'
import { ExportarCsv } from '../application/use-cases/ExportarCsv.js'

const estudianteRepo = new SupabaseEstudianteRepository()
const asistenciaRepo = new SupabaseAsistenciaRepository()
const materiaRepo = new SupabaseMateriaRepository()
const cursoRepo = new SupabaseCursoRepository()
const inscripcionRepo = new SupabaseInscripcionRepository()
const docenteRepo = new SupabaseDocenteRepository()

export const auth = new SupabaseAutenticacionService()

const calcularPorcentaje = new CalcularPorcentaje({ estudianteRepo, asistenciaRepo, cursoRepo })
const consultarResumen = new ConsultarResumen({ estudianteRepo, asistenciaRepo, cursoRepo, inscripcionRepo })

export const casosDeUso = {
    registrarEstudiante: new RegistrarEstudiante({ estudianteRepo, cursoRepo, inscripcionRepo }),
    registrarAsistencia: new RegistrarAsistencia({ estudianteRepo, asistenciaRepo, cursoRepo, inscripcionRepo }),
    consultarHistorial: new ConsultarHistorial({ estudianteRepo, asistenciaRepo, cursoRepo, inscripcionRepo }),
    calcularPorcentaje,
    registrarCurso: new RegistrarCurso({ materiaRepo, cursoRepo }),
    gestionarCuenta: new GestionarCuenta({ auth }),
    cerrarCurso: new CerrarCurso({ cursoRepo }),
    modificarAsistencia: new ModificarAsistencia({ asistenciaRepo, cursoRepo, estudianteRepo, inscripcionRepo }),
    consultarMiHistorial: new ConsultarMiHistorial({ auth, estudianteRepo, inscripcionRepo, cursoRepo, asistenciaRepo, calcularPorcentaje }),
    gestionarPerfil: new GestionarPerfil({ auth, docenteRepo }),
    retirarEstudiante: new RetirarEstudiante({ estudianteRepo, cursoRepo, inscripcionRepo }),
    corregirEstudiante: new CorregirEstudiante({ estudianteRepo, cursoRepo, inscripcionRepo }),
    buscarEstudiantes: new BuscarEstudiantes({ estudianteRepo, inscripcionRepo }),
    consultarResumen,
    consultarGraficos: new ConsultarGraficos({ estudianteRepo, asistenciaRepo, cursoRepo, consultarResumen }),
    exportarCsv: new ExportarCsv({ estudianteRepo, asistenciaRepo, cursoRepo, consultarResumen }),
}