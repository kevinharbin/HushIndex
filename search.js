// Word search for the filters and the highlight menu. Every word has to match, in any order. Punctuation
// is ignored, and a word can start wherever a part of the name does, so "rc2" and "surefire 556" both
// find "Surefire SOCOM556-RC2".

// Other names people search for. The test keeps the name in tests.csv.
const ALSO = [
  [/^FCA /, 'Fox Creek Arms'],
  [/^GDM /, 'Guardian Defense'],
  [/^Diligent Defense /, 'DDC'],
  [/^Huxwrx /, 'OSS'],
  [/^Knight's Armament /, 'KAC'],
  [/^OSS /, 'Huxwrx'],
  [/^Otter Creek Labs /, 'OCL'],
  [/^Radical Defense /, 'RD'],
  [/^Replicator /, 'RR Weapons'],
  [/^RR Weapons /, 'Replicator'],
  [/^T and K /, 'T&K'],
  [/^TBAC /, 'Thunder Beast Arms'],
  [/^Yankee Hill Machine /, 'YHM'],
  [/^\.300 BLK/, 'Blackout'],
  [/^\.300 Win Mag/, '300WM'],
];

const squash = s => s.toLowerCase().replace(/[^\p{L}\p{N}]/gu, '');

// One text without punctuation, and the places in it where a word can start: after a space or
// punctuation, between letters and digits, and at a capital inside a name (SilencerCo).
function index(text) {
  const starts = [];
  let at = 0;
  for (const part of text.match(/\p{Lu}?\p{Ll}+|\p{Lu}+(?!\p{Ll})|\p{L}+|\p{N}+/gu) ?? []) {
    starts.push(at);
    at += part.length;
  }
  return { flat: squash(text), starts };
}

export function searchable(...texts) {
  const also = texts.flatMap(t => ALSO.filter(([name]) => name.test(t)).map(([, other]) => other));
  return [...texts, ...also].map(index);
}

export function searchFor(query) {
  const words = query.split(/\s+/).map(squash).filter(Boolean);
  return entry => words.every(w => entry.some(({ flat, starts }) => starts.some(i => flat.startsWith(w, i))));
}
