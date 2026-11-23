export type Profile = { set: boolean; sex: 'm' | 'w'; age: number; weight: number; height: number; activity: number; goal: 'lose' | 'hold' | 'gain'; rate: number; protKg?: number; adaptive?: boolean; tdee?: number };
export type Macro = { k: number; p: number; c: number; f: number };
export type Portion = { label: string; g: number };
/** Zutat einer Mahlzeit oder ein Eintrag in der Auswahl. Werte k/p/c/f gelten pro 100 g/ml oder pro Portion. */
export type Part = Macro & { name: string; unit: 'g' | 'portion'; ml?: boolean; amount: number; disp?: string; img?: string; parts?: Part[] };
/** unit g: Werte pro 100 g (oder pro 100 ml, wenn ml gesetzt ist). unit portion: Werte pro Portion. */
export type FoodBase = Macro & { name: string; unit: 'g' | 'portion'; ml?: boolean; portions?: Portion[]; img?: string; parts?: Part[] };
export type Food = FoodBase & { id: string };
export type Entry = Food & { slot: string; amount: number; disp?: string };
export type SetRow = { w: number; r: number };
export type WEx = { name: string; sets: SetRow[] };
/** done: Training abgehakt. wmin: Dauer in Minuten. wmet: Intensität als MET-Wert. wkcal: geschätzter Verbrauch. wstart: Zeitstempel der ersten Übung. */
export type Day = { steps: number; meals: Entry[]; workout: WEx[]; done?: boolean; wmin?: number; wmet?: number; wkcal?: number; wstart?: number; acts?: Activity[] };
/** Manuell eingetragene Aktivität mit selbst geschätztem Verbrauch, z. B. Kickboxen oder Umzug. */
export type Activity = { id: string; name: string; min: number; kcal: number };
export type PlanEx = { name: string; sets: number; reps: number };
export type Plan = { id: string; name: string; ex: PlanEx[] };
export type Exercise = { name: string; group: string };
export type Last = { d: string; sets: SetRow[]; pd?: string; ps?: SetRow[] };
export type Train = { plans: Plan[]; custom: Exercise[]; last: Record<string, Last> };
export type Lists = { shop: { id: string; t: string; done: boolean }[]; notes: { id: string; title: string; text: string }[] };
export type Foods = { items: Food[] };
/** Gewichtsverlauf: Datum (JJJJ-MM-TT) -> kg */
export type Log = { w: Record<string, number> };
