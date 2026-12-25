import type { Habit, LifeGoal, ListT, Product, State } from './store'
import { SEED_GOALS, SEED_HABITS, SEED_LISTS, SEED_PRODUCTS } from './profile'

export type ApplyProfileSummary = {
  addedGoals: number
  addedHabits: number
  addedProducts: number
  addedLists: number
}

const makeId = () => Math.random().toString(36).slice(2, 10)

/**
 * Non-destructively merges Roya's Personal Master Profile into an existing
 * LUNAR state without deleting or overwriting any existing records.
 */
export function applyMasterProfile(
  state: State,
  createId: () => string = makeId,
): { next: State; summary: ApplyProfileSummary } {
  const hasGoal = new Set(state.life.goals.map((g) => g.title))
  const hasHabit = new Set(state.habits.map((h) => h.name))
  const hasProduct = new Set(state.products.map((p) => p.name))
  const hasList = new Set(state.lists.map((l) => l.title))

  const newGoals: LifeGoal[] = SEED_GOALS.filter((g) => !hasGoal.has(g.title)).map((g) => ({
    id: createId(),
    area: g.area,
    title: g.title,
    status: g.status as LifeGoal['status'],
    hz: g.hz,
    note: g.note,
  }))

  const newHabits: Habit[] = SEED_HABITS.filter((h) => !hasHabit.has(h.name)).map((h) => ({
    id: createId(),
    name: h.name,
    emoji: h.emoji,
    target: h.target,
    days: [],
  }))

  const newProducts: Product[] = SEED_PRODUCTS.filter((p) => !hasProduct.has(p.name)).map((p) => ({
    id: createId(),
    name: p.name,
    brand: p.brand || '',
    cat: p.cat,
    skin: p.skin || 'چرب و مستعد آکنه',
    actives: p.actives,
    howto: p.howto || '',
    fav: false,
    notes: p.notes,
  }))

  const newLists: ListT[] = SEED_LISTS.filter((l) => !hasList.has(l.title)).map((l) => ({
    id: createId(),
    title: l.title,
    emoji: l.emoji,
    items: l.items.map((text) => ({ id: createId(), text, done: false })),
  }))

  const next: State = {
    ...state,
    lists: [...state.lists, ...newLists],
    habits: [...state.habits, ...newHabits],
    products: [...state.products, ...newProducts],
    life: {
      ...state.life,
      name: state.life.name || 'رویا',
      applied: true,
      goals: [...state.life.goals, ...newGoals],
    },
  }

  return {
    next,
    summary: {
      addedGoals: newGoals.length,
      addedHabits: newHabits.length,
      addedProducts: newProducts.length,
      addedLists: newLists.length,
    },
  }
}

export function buildProfileAiSnapshot(state: State) {
  const unconfirmedGoals = state.life.goals
    .filter((g) => g.status === 'unconfirmed')
    .map((g) => g.title)
  const latestWeight = [...state.weights].sort((a, b) => a.date.localeCompare(b.date)).slice(-1)[0]
  return {
    preferredName: state.life.name || 'رویا',
    profession: 'General Practitioner (GP), MD graduate in Iran',
    languages: { native: 'Persian', english: 'intermediate (IELTS Academic & OET prep)', spanish: 'learning' },
    primaryAcademicTarget: 'Fully funded PhD in Biomedical Sciences / Skin Regeneration / Cancer / Medical AI by 2028 (Europe, Australia, Canada, Switzerland)',
    aestheticProjectName: 'کتابخانه آموزش تزریق زیبایی (Dark Academia Medical Library)',
    skinProfile: 'Oily skin with comedones, enlarged pores, jawline/cheek acne, post-inflammatory hyperpigmentation; avoid The Ordinary & avoid duplicates; respect Iran product availability',
    hairProfile: 'Bleached, damaged, thinning hair with oily scalp',
    nutritionContext: '3-meal realistic Iranian plan; lunch usually cooked ~9 AM for self & husband; prefers less fish/tuna',
    currentWeightKg: latestWeight ? latestWeight.kg : 'unconfirmed (historical 80kg target 66kg @ 164cm needs confirmation)',
    unconfirmedHistoricalItems: unconfirmedGoals,
    lumiAcademySeparate: true,
  }
}
