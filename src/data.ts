import { Exercise, FoodBase } from './types';

export const SLOTS: [string, string][] = [['fr', 'Frühstück'], ['mi', 'Mittagessen'], ['ab', 'Abendessen'], ['sn', 'Snacks']];
export const slotName = (s: string) => SLOTS.find((x) => x[0] === s)?.[1] ?? '';

/* Richtwerte pro 100 g bzw. pro 100 ml, dazu übliche Einheiten wie Scheibe, Stück oder Glas */
const f = (name: string, k: number, p: number, c: number, fat: number, portions?: [string, number][], ml?: boolean): FoodBase =>
  ({ name, unit: 'g', k, p, c, f: fat, ml, portions: portions?.map(([label, g]) => ({ label, g })) });
export const STD: FoodBase[] = [
  f('Haferflocken', 370, 13.5, 59, 7, [['EL', 10], ['Portion', 50]]),
  f('Reis, gekocht', 130, 2.7, 28, 0.3, [['Portion', 180]]),
  f('Nudeln, gekocht', 150, 5.5, 30, 0.9, [['Portion', 200]]),
  f('Kartoffeln, gekocht', 73, 1.9, 15.4, 0.1, [['Stück', 90]]),
  f('Süßkartoffel', 86, 1.6, 20, 0.1, [['Stück', 200]]),
  f('Vollkornbrot', 220, 7.5, 40, 1.5, [['Scheibe', 50]]),
  f('Toastbrot', 260, 8, 48, 3.5, [['Scheibe', 25]]),
  f('Brötchen', 270, 9, 53, 1.5, [['Stück', 60]]),
  f('Hähnchenbrust, roh', 110, 23, 0, 1.5, [['Stück', 150]]),
  f('Rinderhackfleisch', 240, 18, 0, 19, [['Portion', 125]]),
  f('Lachs', 200, 20, 0, 13, [['Filet', 125]]),
  f('Thunfisch im eigenen Saft', 110, 25, 0, 1, [['Dose', 130]]),
  f('Ei', 150, 12.5, 0.7, 10.8, [['Stück (M)', 60]]),
  f('Magerquark', 67, 12, 4, 0.3, [['EL', 30], ['Becher', 250]]),
  f('Skyr natur', 63, 11, 4, 0.2, [['EL', 30], ['Becher', 450]]),
  f('Griechischer Joghurt 10 %', 130, 6, 4, 10, [['Becher', 150]]),
  f('Milch 1,5 %', 47, 3.4, 4.9, 1.5, [['Glas', 250], ['Schuss', 30]], true),
  f('Milch 3,5 %', 65, 3.4, 4.8, 3.6, [['Glas', 250], ['Schuss', 30]], true),
  f('Haferdrink', 46, 0.8, 6.7, 1.5, [['Glas', 250]], true),
  f('Orangensaft', 45, 0.7, 9, 0.2, [['Glas', 250]], true),
  f('Apfelsaft', 46, 0.1, 11, 0.1, [['Glas', 250]], true),
  f('Cola', 42, 0, 10.6, 0, [['Glas', 250], ['Dose', 330]], true),
  f('Gouda', 350, 24, 0, 28, [['Scheibe', 25]]),
  f('Mozzarella', 250, 18, 1.5, 19, [['Kugel', 125]]),
  f('Banane', 90, 1.1, 20, 0.3, [['Stück', 120]]),
  f('Apfel', 54, 0.3, 11.4, 0.2, [['Stück', 150]]),
  f('Beeren, gemischt', 45, 0.8, 7, 0.4, [['Handvoll', 80]]),
  f('Brokkoli', 34, 3.3, 2.7, 0.4, [['Portion', 150]]),
  f('Tomate', 18, 0.9, 2.6, 0.2, [['Stück', 100]]),
  f('Avocado', 160, 1.9, 3.6, 14, [['Stück', 150]]),
  f('Olivenöl', 884, 0, 0, 100, [['EL', 10], ['TL', 4]]),
  f('Butter', 740, 0.7, 0.6, 82, [['Portion', 10]]),
  f('Erdnussbutter', 600, 25, 12, 50, [['EL', 15], ['TL', 7]]),
  f('Mandeln', 590, 21, 5.5, 52, [['Handvoll', 25]]),
  f('Whey-Proteinpulver', 380, 78, 6, 5, [['Messlöffel', 30]]),
  f('Linsen, gekocht', 115, 9, 17, 0.5, [['Portion', 150]]),
  f('Kidneybohnen, Dose', 105, 7.5, 14, 0.6, [['Dose', 250]]),
  f('Tofu natur', 125, 13, 1.5, 7.5, [['Block', 200]]),
];

const EX: [string, string][] = [
  ['Bankdrücken', 'Brust'], ['Schrägbankdrücken', 'Brust'], ['Kurzhantel-Bankdrücken', 'Brust'], ['Butterfly', 'Brust'], ['Liegestütze', 'Brust'], ['Dips', 'Brust'],
  ['Klimmzüge', 'Rücken'], ['Latzug', 'Rücken'], ['Langhantelrudern', 'Rücken'], ['Rudern am Kabel', 'Rücken'], ['Kreuzheben', 'Rücken'],
  ['Kniebeugen', 'Beine'], ['Beinpresse', 'Beine'], ['Ausfallschritte', 'Beine'], ['Beinstrecker', 'Beine'], ['Beinbeuger', 'Beine'], ['Rumänisches Kreuzheben', 'Beine'], ['Wadenheben', 'Beine'], ['Hip Thrust', 'Beine'],
  ['Schulterdrücken', 'Schultern'], ['Seitheben', 'Schultern'], ['Face Pulls', 'Schultern'],
  ['Bizepscurls', 'Arme'], ['Hammercurls', 'Arme'], ['Trizepsdrücken am Kabel', 'Arme'], ['French Press', 'Arme'],
  ['Plank', 'Core'], ['Crunches', 'Core'], ['Beinheben', 'Core'],
];
export const EXS: Exercise[] = EX.map((a) => ({ name: a[0], group: a[1] }));
export const GROUPS = ['Brust', 'Rücken', 'Beine', 'Schultern', 'Arme', 'Core', 'Sonstiges'];

/*
 * Gerichte vom Imbiss, Lieferdienst und Bäcker: grobe Richtwerte pro 100 g, ermittelt aus üblichen Nährwertangaben.
 * Echte Portionen schwanken stark (Fleischmenge, Soße, Brot). Für genaue Werte lieber selbst wiegen oder Packung scannen.
 */
export const DISHES: FoodBase[] = [
  f('Döner Kebab im Brot', 215, 11, 22, 9, [['Döner', 400]]),
  f('Dürüm Döner', 210, 10, 22, 9, [['Dürüm', 400]]),
  f('Dönerteller mit Pommes und Salat', 175, 9, 14, 9.5, [['Teller', 550]]),
  f('Dönerteller mit Reis und Salat', 160, 9, 16, 6.5, [['Teller', 550]]),
  f('Döner Box (Fleisch, Pommes, Soße)', 230, 10, 16, 14, [['Box', 450]]),
  f('Lahmacun mit Salat', 200, 8, 26, 7, [['Stück', 250]]),
  f('Falafel im Brot', 230, 7, 30, 9, [['Stück', 350]]),
  f('Gyros mit Pommes und Tzatziki', 210, 11, 15, 12, [['Teller', 500]]),
  f('Currywurst', 255, 10, 8, 20, [['Portion', 150]]),
  f('Currywurst mit Pommes', 230, 6, 22, 13, [['Portion', 400]]),
  f('Pommes frites', 290, 3.4, 36, 15, [['Kleine Portion', 100], ['Portion', 150]]),
  f('Bratwurst', 300, 13, 1, 27, [['Stück', 100]]),
  f('Schnitzel, paniert', 240, 18, 12, 13, [['Stück', 180]]),
  f('Pizza Margherita', 250, 10, 32, 9, [['Pizza', 350], ['Stück (1/8)', 45]]),
  f('Pizza Salami', 275, 12, 30, 12, [['Pizza', 380], ['Stück (1/8)', 48]]),
  f('Pizza Tonno', 245, 13, 29, 8.5, [['Pizza', 400]]),
  f('Burger (Restaurant)', 250, 13, 20, 13, [['Burger', 300]]),
  f('Cheeseburger (Fast Food)', 255, 13, 28, 10, [['Stück', 120]]),
  f('Chicken Nuggets', 270, 15, 17, 16, [['6 Stück', 100], ['9 Stück', 150]]),
  f('Sushi, Maki und Nigiri gemischt', 150, 6, 28, 1.5, [['8 Stück', 200]]),
  f('Spaghetti Bolognese', 150, 7, 18, 5, [['Teller', 400]]),
  f('Gebratene Nudeln mit Hähnchen (Asia)', 170, 8, 22, 5.5, [['Box', 400]]),
  f('Gebratener Reis mit Hähnchen (Asia)', 175, 8, 24, 5, [['Box', 400]]),
  f('Wrap mit Hähnchen', 200, 11, 20, 8, [['Stück', 250]]),
  f('Belegtes Brötchen (Käse oder Wurst)', 260, 11, 30, 10, [['Stück', 120]]),
  f('Brezel', 265, 7, 52, 2.5, [['Stück', 90]]),
  f('Croissant', 400, 8, 45, 21, [['Stück', 60]]),
  f('Nougat-Bits (Schoko-Nougat-Snack)', 540, 6, 57, 31, [['Handvoll', 25], ['Packung', 200]]),
];

