<script setup>
import { computed } from 'vue'

const props = defineProps({
    puntos: { type: Array, required: true },   // [{ fecha, estado, porcentaje|null }]
    minimo: { type: Number, default: 75 },
})

const W = 640
const H = 280
const M = { izq: 44, der: 16, arr: 16, abajo: 44 }
const ancho = W - M.izq - M.der
const alto = H - M.arr - M.abajo
const MARCAS = [0, 25, 50, 75, 100]

const fmtCorta = (d) => d.split('-').reverse().slice(0, 2).join('/')
const fmtLarga = (d) => d.split('-').reverse().join('/')
const x = (i) => M.izq + (props.puntos.length > 1 ? (i / (props.puntos.length - 1)) * ancho : ancho / 2)
const y = (p) => M.arr + alto - (p / 100) * alto

const dibujables = computed(() =>
    props.puntos.map((p, i) => ({ ...p, i })).filter((p) => p.porcentaje !== null))
const linea = computed(() => dibujables.value.map((p) => `${x(p.i)},${y(p.porcentaje)}`).join(' '))
const etiquetasX = computed(() => {
    const n = props.puntos.length
    const paso = Math.max(1, Math.ceil(n / 8))
    const indices = new Set([0, n - 1])
    for (let i = 0; i < n; i += paso) indices.add(i)
    return [...indices].filter((i) => i >= 0).sort((a, b) => a - b)
        .map((i) => ({ i, texto: fmtCorta(props.puntos[i].fecha) }))
})
</script>

<template>
    <p v-if="!dibujables.length" class="vacio">Sin datos: este estudiante aún no tiene sesiones computables.</p>
    <div v-else>
        <svg class="grafico" :viewBox="`0 0 ${W} ${H}`" role="img"
            aria-label="Evolución del porcentaje de asistencia sesión a sesión">
            <g v-for="m in MARCAS" :key="m">
                <line class="g-eje" :x1="M.izq" :x2="W - M.der" :y1="y(m)" :y2="y(m)" />
                <text class="g-texto" :x="M.izq - 6" :y="y(m) + 4" text-anchor="end">{{ m }}%</text>
            </g>
            <line class="g-min" :x1="M.izq" :x2="W - M.der" :y1="y(minimo)" :y2="y(minimo)" />
            <text class="g-texto" :x="W - M.der" :y="y(minimo) - 5" text-anchor="end">Mínimo {{ minimo }} %</text>
            <polyline class="g-linea" :points="linea" />
            <circle v-for="p in dibujables" :key="p.i" class="g-punto" :class="'p-' + p.estado" :cx="x(p.i)"
                :cy="y(p.porcentaje)" r="5">
                <title>{{ fmtLarga(p.fecha) }} · {{ p.estado }} · {{ p.porcentaje.toFixed(2) }} %</title>
            </circle>
            <text v-for="e in etiquetasX" :key="e.i" class="g-texto" :x="x(e.i)" :y="H - M.abajo + 18"
                text-anchor="middle">{{ e.texto }}</text>
        </svg>
        <div class="leyenda">
            <span><i class="p-PRESENTE"></i>Presente</span>
            <span><i class="p-AUSENTE"></i>Ausente</span>
            <span><i class="p-JUSTIFICADO"></i>Justificado</span>
            <span>Cada punto es el porcentaje acumulado hasta esa sesión (pasa el cursor para ver el detalle).</span>
        </div>
    </div>
</template>