import { supabase } from '../supabase/client.js'
import { traducir } from '../supabase/errores.js'
import { Asistencia } from '../../domain/entities/Asistencia.js'
import { AsistenciaRepository } from '../../application/ports/contratos.js'

const aEntidad = (r) => r && new Asistencia({
    id: r.id, estudianteId: r.estudiante_id, cursoId: r.curso_id, fecha: r.fecha, estado: r.estado, motivo: r.motivo,
    creadoPor: r.creado_por, creadoEn: r.creado_en, modificadoPor: r.modificado_por, modificadoEn: r.modificado_en,
})

export class SupabaseAsistenciaRepository extends AsistenciaRepository {
    async guardar(a) {
        const { data, error } = await supabase.from('asistencia')
            .insert({ estudiante_id: a.estudianteId, curso_id: a.cursoId, fecha: a.fecha, estado: a.estado, motivo: a.motivo })
            .select().single()
        if (error) throw traducir(error)
        return aEntidad(data)
    }
    async actualizar(a) {
        const { data, error } = await supabase.from('asistencia')
            .update({ estado: a.estado, motivo: a.motivo }).eq('id', a.id).select().single()
        if (error) throw traducir(error)
        return aEntidad(data)
    }
    async buscarPorId(id) {
        const { data, error } = await supabase.from('asistencia').select('*').eq('id', id).maybeSingle()
        if (error) throw traducir(error)
        return aEntidad(data)
    }
    async existe(estudianteId, cursoId, fecha) {
        const { count, error } = await supabase.from('asistencia').select('id', { count: 'exact', head: true })
            .eq('estudiante_id', estudianteId).eq('curso_id', cursoId).eq('fecha', fecha)
        if (error) throw traducir(error)
        return count > 0
    }
    async listarPorEstudiante(estudianteId, cursoId, { desde = null, hasta = null } = {}) {
        let q = supabase.from('asistencia').select('*')
            .eq('estudiante_id', estudianteId).eq('curso_id', cursoId).order('fecha', { ascending: false })
        if (desde) q = q.gte('fecha', desde)
        if (hasta) q = q.lte('fecha', hasta)
        const { data, error } = await q
        if (error) throw traducir(error)
        return data.map(aEntidad)
    }
    async listarPorSesion(cursoId, fecha) {
        const { data, error } = await supabase.from('asistencia').select('*').eq('curso_id', cursoId).eq('fecha', fecha)
        if (error) throw traducir(error)
        return data.map(aEntidad)
    }
    // Supabase devuelve como máximo 1000 filas por consulta: se lee por páginas
    async listarPorCurso(cursoId) {
        const TAM = 1000
        const filas = []
        for (let desde = 0; ; desde += TAM) {
            const { data, error } = await supabase.from('asistencia').select('*').eq('curso_id', cursoId)
                .order('fecha', { ascending: false }).order('id').range(desde, desde + TAM - 1)
            if (error) throw traducir(error)
            filas.push(...data)
            if (data.length < TAM) break
        }
        return filas.map(aEntidad)
    }
}