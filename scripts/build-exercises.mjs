// Genera public/exercises.json a partir de https://github.com/hasaneyldrm/exercises-dataset
// (datos bajo licencia MIT). Uso:
//   git clone --depth 1 https://github.com/hasaneyldrm/exercises-dataset /tmp/exercises-dataset
//   node scripts/build-exercises.mjs /tmp/exercises-dataset/data/exercises.json
import { readFileSync, writeFileSync } from 'node:fs'

const source = process.argv[2]
if (!source) {
  console.error('Uso: node scripts/build-exercises.mjs <ruta a data/exercises.json>')
  process.exit(1)
}

const DURATION_WORDS = /\b(stretch|plank|hold|hang|pose|walking|run|jog|bike|cycling|elliptical|stepmill|skierg|ergometer)\b/

/** Cómo se registra cada serie: peso y repeticiones, solo repeticiones o tiempo. */
function kindOf(e) {
  if (/burpee|push-?up|squat|lunge|jack/.test(e.name) && e.equipment === 'body weight') return 'reps'
  if (e.category === 'cardio' || DURATION_WORDS.test(e.name)) return 'time'
  if (['body weight', 'assisted', 'band', 'resistance band', 'stability ball', 'roller', 'wheel roller', 'bosu ball'].includes(e.equipment)) return 'reps'
  return 'weight'
}

const raw = JSON.parse(readFileSync(source, 'utf8'))
// Nombres en español, traducidos aparte (el dataset solo trae los nombres en inglés).
const namesEs = JSON.parse(readFileSync(new URL('./exercise-names-es.json', import.meta.url), 'utf8'))
const missing = raw.filter((e) => !namesEs[e.id])
if (missing.length > 0) {
  console.error(`Faltan nombres en español para: ${missing.map((e) => `${e.id} ${e.name}`).join(', ')}`)
  process.exit(1)
}
const exercises = raw
  .map((e) => ({
    id: e.id,
    name: namesEs[e.id],
    nameEn: e.name,
    category: e.category,
    equipment: e.equipment,
    target: e.target,
    secondary: [...new Set(e.secondary_muscles)],
    kind: kindOf(e),
    media: `${e.id}-${e.media_id}`,
    steps: e.instruction_steps?.es ?? [],
  }))
  .sort((a, b) => a.name.localeCompare(b.name, 'es'))

writeFileSync('public/exercises.json', JSON.stringify(exercises))
console.log(`${exercises.length} ejercicios escritos en public/exercises.json`)
