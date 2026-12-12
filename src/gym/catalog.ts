import { useEffect, useState } from 'react'
import type { ExerciseKind } from './model'

/** Ejercicio del catálogo (public/exercises.json, generado con scripts/build-exercises.mjs). */
export interface Exercise {
  id: string
  /** Nombre en español (scripts/exercise-names-es.json). */
  name: string
  /** Nombre original en inglés, como en el dataset. */
  nameEn: string
  category: string
  equipment: string
  target: string
  secondary: string[]
  kind: ExerciseKind
  /** Nombre base de la imagen y el GIF en el dataset. */
  media: string
  /** Pasos en español. */
  steps: string[]
}


const MEDIA_BASE = 'https://raw.githubusercontent.com/hasaneyldrm/exercises-dataset/main'

export const thumbUrl = (media: string) => `${MEDIA_BASE}/images/${media}.jpg`
export const gifUrl = (media: string) => `${MEDIA_BASE}/videos/${media}.gif`

let cache: Promise<Exercise[]> | null = null

export function loadCatalog(): Promise<Exercise[]> {
  cache ??= fetch(`${import.meta.env.BASE_URL}exercises.json`)
    .then((r) => {
      if (!r.ok) throw new Error(`HTTP ${r.status}`)
      return r.json() as Promise<Exercise[]>
    })
    .catch((e) => {
      cache = null
      throw e
    })
  return cache
}

/** Catálogo completo; null mientras carga. */
export function useCatalog(): Exercise[] | null {
  const [list, setList] = useState<Exercise[] | null>(null)
  useEffect(() => {
    let alive = true
    loadCatalog()
      .then((l) => alive && setList(l))
      .catch(() => alive && setList([]))
    return () => {
      alive = false
    }
  }, [])
  return list
}

export const CATEGORY_LABELS: Record<string, string> = {
  chest: 'Pecho',
  back: 'Espalda',
  shoulders: 'Hombros',
  'upper arms': 'Brazos',
  'lower arms': 'Antebrazos',
  'upper legs': 'Piernas',
  'lower legs': 'Pantorrillas',
  waist: 'Abdomen',
  cardio: 'Cardio',
  neck: 'Cuello',
}

export const EQUIPMENT_LABELS: Record<string, string> = {
  'body weight': 'Peso corporal',
  dumbbell: 'Mancuerna',
  barbell: 'Barra',
  'olympic barbell': 'Barra olímpica',
  'ez barbell': 'Barra Z',
  'trap bar': 'Barra hexagonal',
  cable: 'Polea',
  'leverage machine': 'Máquina',
  'smith machine': 'Máquina Smith',
  'sled machine': 'Prensa',
  kettlebell: 'Kettlebell',
  band: 'Banda',
  'resistance band': 'Banda de resistencia',
  weighted: 'Con lastre',
  'stability ball': 'Balón de estabilidad',
  'medicine ball': 'Balón medicinal',
  'bosu ball': 'Bosu',
  assisted: 'Asistido',
  rope: 'Cuerda',
  roller: 'Rodillo',
  'wheel roller': 'Rueda abdominal',
  hammer: 'Martillo',
  tire: 'Llanta',
  'upper body ergometer': 'Ergómetro de brazos',
  'skierg machine': 'SkiErg',
  'stationary bike': 'Bicicleta estática',
  'elliptical machine': 'Elíptica',
  'stepmill machine': 'Escaladora',
}

const MUSCLE_LABELS: Record<string, string> = {
  abs: 'Abdominales',
  abdominals: 'Abdominales',
  'lower abs': 'Abdomen bajo',
  pectorals: 'Pectorales',
  chest: 'Pecho',
  'upper chest': 'Pecho superior',
  biceps: 'Bíceps',
  triceps: 'Tríceps',
  brachialis: 'Braquial',
  glutes: 'Glúteos',
  delts: 'Deltoides',
  deltoids: 'Deltoides',
  'rear deltoids': 'Deltoides posterior',
  shoulders: 'Hombros',
  'upper back': 'Espalda alta',
  back: 'Espalda',
  'lower back': 'Espalda baja',
  lats: 'Dorsales',
  'latissimus dorsi': 'Dorsales',
  calves: 'Pantorrillas',
  soleus: 'Sóleo',
  quads: 'Cuádriceps',
  quadriceps: 'Cuádriceps',
  forearms: 'Antebrazos',
  'cardiovascular system': 'Cardiovascular',
  hamstrings: 'Isquiotibiales',
  spine: 'Lumbares',
  traps: 'Trapecio',
  trapezius: 'Trapecio',
  adductors: 'Aductores',
  abductors: 'Abductores',
  'inner thighs': 'Aductores',
  groin: 'Ingle',
  'serratus anterior': 'Serrato',
  'levator scapulae': 'Cuello',
  'hip flexors': 'Flexores de cadera',
  obliques: 'Oblicuos',
  core: 'Core',
  rhomboids: 'Romboides',
  'rotator cuff': 'Manguito rotador',
  ankles: 'Tobillos',
  'ankle stabilizers': 'Tobillos',
  feet: 'Pies',
  shins: 'Tibiales',
  wrists: 'Muñecas',
  'wrist flexors': 'Flexores de muñeca',
  'wrist extensors': 'Extensores de muñeca',
  hands: 'Manos',
  'grip muscles': 'Agarre',
  sternocleidomastoid: 'Esternocleidomastoideo',
}

/** Filtro de músculo: músculos objetivo del dataset agrupados por zona. */
export const MUSCLE_GROUPS: [string, string[]][] = [
  ['Tren superior', ['pectorals', 'lats', 'upper back', 'traps', 'delts', 'biceps', 'triceps', 'forearms', 'serratus anterior', 'levator scapulae']],
  ['Core', ['abs', 'spine']],
  ['Tren inferior', ['quads', 'hamstrings', 'glutes', 'calves', 'adductors', 'abductors']],
  ['Cardio', ['cardiovascular system']],
]

/** Filtro de equipo agrupado por tipo. */
export const EQUIPMENT_GROUPS: [string, string[]][] = [
  ['Pesas libres', ['barbell', 'olympic barbell', 'ez barbell', 'trap bar', 'dumbbell', 'kettlebell', 'weighted', 'medicine ball']],
  ['Máquinas y poleas', ['cable', 'leverage machine', 'smith machine', 'sled machine', 'assisted']],
  ['Sin equipo y accesorios', ['body weight', 'band', 'resistance band', 'stability ball', 'bosu ball', 'rope', 'roller', 'wheel roller', 'hammer', 'tire']],
  ['Cardio', ['stationary bike', 'elliptical machine', 'stepmill machine', 'skierg machine', 'upper body ergometer']],
]

export const categoryLabel = (c: string) => CATEGORY_LABELS[c] ?? c
export const equipmentLabel = (e: string) => EQUIPMENT_LABELS[e] ?? e
export const muscleLabel = (m: string) => MUSCLE_LABELS[m] ?? m

/** "barbell bench press" → "Barbell Bench Press". */
export function displayName(name: string): string {
  return name.replace(/(^|[\s(/-])(\p{L})/gu, (_, sep: string, ch: string) => sep + ch.toUpperCase())
}

const normalize = (text: string) =>
  text
    .toLowerCase()
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')

/** Entre resultados igual de buenos, primero el equipo más común. */
const COMMON_EQUIPMENT = ['barbell', 'dumbbell', 'body weight', 'cable', 'leverage machine']
const equipmentPriority = (e: Exercise) => {
  const i = COMMON_EQUIPMENT.indexOf(e.equipment)
  return i < 0 ? COMMON_EQUIPMENT.length : i
}

/** Nombres en español frecuentes → como aparecen en el dataset (en inglés). */
const SPANISH_ALIASES: [RegExp, string][] = [
  [/\bpress (de )?banca\b/g, 'bench press'],
  [/\bpress militar\b/g, 'military press'],
  [/\bpress de hombros?\b/g, 'shoulder press'],
  [/\bpeso muerto\b/g, 'deadlift'],
  [/\bsentadillas?\b/g, 'squat'],
  [/\bdominadas?\b/g, 'pull up'],
  [/\bflexion(es)? de brazos?\b|\bflexiones\b|\blagartijas?\b/g, 'push up'],
  [/\bfondos?\b/g, 'dip'],
  [/\bzancadas?\b|\bestocadas?\b/g, 'lunge'],
  [/\belevaciones? laterales?\b/g, 'lateral raise'],
  [/\belevaciones? de (talones|pantorrillas?)\b/g, 'calf raise'],
  [/\bjalon( al pecho)?\b/g, 'pulldown'],
  [/\bprensa( de piernas)?\b/g, 'leg press'],
  [/\bremo\b/g, 'row'],
  [/\baperturas?\b/g, 'fly'],
  [/\bencogimientos?\b/g, 'shrug'],
  [/\bplancha\b/g, 'plank'],
  [/\bcrunch(es)?\b|\babdominales\b/g, 'crunch'],
  [/\bextension(es)?\b/g, 'extension'],
  [/\bsaltar (la )?cuerda\b|\bsalto de cuerda\b/g, 'jump rope'],
  [/\bburpees?\b/g, 'burpee'],
  [/\bmartillo\b/g, 'hammer'],
  [/\binclinado\b/g, 'incline'],
  [/\bdeclinado\b/g, 'decline'],
]

const expandAliases = (phrase: string) => SPANISH_ALIASES.reduce((text, [re, en]) => text.replace(re, en), phrase)

/**
 * Busca por nombre, músculo o equipo (en inglés o español); todas las palabras deben aparecer.
 * Primero el nombre exacto, luego los que empiezan con la búsqueda y los que la contienen tal cual;
 * a igualdad, el equipo más común y el nombre más corto.
 */
export function searchExercises(list: Exercise[], query: string, muscle: string | null, equipment: string | null): Exercise[] {
  const typed = normalize(query).trim().replace(/-/g, ' ').replace(/\s+/g, ' ')
  // Se busca lo escrito y también su versión con los nombres en inglés del dataset.
  const phrases = [...new Set([typed, expandAliases(typed)])]
  const wordLists = phrases.map((p) => p.split(' ').filter(Boolean))
  const clean = (name: string) => normalize(name).replace(/-/g, ' ')
  const found = list.filter((e) => {
    if (muscle && e.target !== muscle) return false
    if (equipment && e.equipment !== equipment) return false
    if (typed === '') return true
    const haystack = [clean(e.name), clean(e.nameEn), e.target, e.equipment, normalize(equipmentLabel(e.equipment)), normalize(muscleLabel(e.target))].join(' ')
    return wordLists.some((words) => words.every((w) => haystack.includes(w)))
  })
  if (typed === '') return found
  // Lo escrito pesa más que su traducción al inglés: "sentadilla" pone primero "Sentadilla…" y no "Envión con sentadilla".
  const rank = (e: Exercise) =>
    Math.min(
      ...phrases.flatMap((p, i) =>
        [clean(e.name), clean(e.nameEn)].map((name) => (name === p ? 0 : name.startsWith(p) ? 1 : name.includes(p) ? 2 : 3) + i * 0.5),
      ),
    )
  return found
    .map((e) => ({ e, r: rank(e) }))
    .sort((a, b) => a.r - b.r || equipmentPriority(a.e) - equipmentPriority(b.e) || a.e.name.length - b.e.name.length)
    .map((x) => x.e)
}
