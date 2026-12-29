const photoFiles = import.meta.glob("../assets/photos/*.webp", { eager: true, import: "default" }) as Record<string, string>;
const shotFiles = import.meta.glob("../assets/shots/*.webp", { eager: true, import: "default" }) as Record<string, string>;

const iconFiles = import.meta.glob("../assets/icons/*", { eager: true, import: "default" }) as Record<string, string>;
export const icon = (file: string) => iconFiles[`../assets/icons/${file}`];

export const photo = (name: string) => photoFiles[`../assets/photos/${name}.webp`];
export const shot = (name: string) => shotFiles[`../assets/shots/${name}.webp`];

export const links = {
  email: "oh.26.email@gmail.com",
  github: "https://github.com/oskar26",
  x: "https://x.com/OskarOh2",
  finnos: "https://github.com/Finn-Technologies/FinnOS",
  finnOrg: "https://github.com/Finn-Technologies",
  share: "https://github.com/Finn-Technologies/Share",
  flourish: "https://github.com/Finn-Technologies/Flourish",
  hain: "https://github.com/oskar26/hain",
  hainSite: "https://oskar26.github.io/hain/",
  hainApk: "https://github.com/oskar26/hain/releases/tag/nightly",
  fftoolbox: "https://github.com/oskar26/FFToolbox",
  zockbox: "https://github.com/oskar26/zockbox",
  zockboxSite: "https://oskar26.github.io/zockbox/",
  procam: "https://github.com/oskar26/procam",
  pica: "https://github.com/oskar26/pica",
  nach: "https://nachhilfe-sv.de/#/welcome",
  nachRepo: "https://github.com/oskar26/nachhilfeb-rse",
  vox: "https://vox-icari.de/",
};

export type Photo = {
  file: string;
  de: string;
  en: string;
  w: number;
  h: number;
  alt: string;
};

export type Series = { id: string; de: string; en: string; photos: Photo[] };

export const selfPortraits: Series = {
  id: "selbstportraet",
  de: "Selbstporträt – Ich-Perspektive",
  en: "Self-portrait, first-person view",
  photos: [
    { file: "selbst-1", de: "Mein Weg", en: "My way", w: 1089, h: 1500, alt: "View over the handlebars and basket of a bicycle" },
    { file: "selbst-2", de: "Vorne sitzen", en: "Sitting up front", w: 1128, h: 1500, alt: "View through the front window of a bus" },
    { file: "selbst-3", de: "Muster mich nicht", en: "Don't muster me", w: 785, h: 1500, alt: "A phone held in one hand, showing a social media feed" },
  ],
};

export const otherSeries: Series[] = [
  {
    id: "kiez",
    de: "Mein Kiez, mein Block, mein Dorf",
    en: "My hood, my block, my village",
    photos: [
      { file: "kiez-1", de: "Die letzte Hoffnung, Rondorf", en: "The last hope, Rondorf", w: 1500, h: 891, alt: "A kiosk at a replacement bus stop in Cologne-Rondorf" },
      { file: "kiez-2", de: "Strandgut", en: "Flotsam", w: 1128, h: 1500, alt: "A muddy rental bike pulled out of the Rhine" },
      { file: "kiez-3", de: "Wächter", en: "Guards", w: 1500, h: 840, alt: "Three figures with crossed arms and a dog painted on the base of a house" },
    ],
  },
  {
    id: "frieden",
    de: "Straße des Friedens",
    en: "Street of peace",
    photos: [
      { file: "frieden-1", de: "Abrüstung", en: "Disarmament", w: 1500, h: 999, alt: "Young people smashing a cardboard tank" },
      { file: "frieden-2", de: "Frieden, bewacht", en: "Peace, under guard", w: 1500, h: 935, alt: "The word FRIEDEN in large letters on a square, police vans behind it" },
      { file: "frieden-3", de: "Die Jugend eine Zukunft", en: "A future for the young", w: 1500, h: 999, alt: "Students marching through Cologne during a school strike" },
    ],
  },
  {
    id: "schnittpunkte",
    de: "Schnittpunkte",
    en: "Intersections",
    photos: [
      { file: "schnitt-1", de: "Auf Augenhöhe", en: "At eye level", w: 1500, h: 923, alt: "Two homeless men talking on the square by Cologne Cathedral, one sitting on the ground next to a man in a wheelchair" },
      { file: "schnitt-2", de: "Zwischen Zug und Dom", en: "Between train and cathedral", w: 1500, h: 999, alt: "Travellers with suitcases passing a protest and police at Cologne central station" },
      { file: "schnitt-3", de: "Gegenüber", en: "Face to face", w: 1500, h: 532, alt: "Red flags at a protest next to police vans" },
    ],
  },
];

export const allPhotos: Photo[] = [...selfPortraits.photos, ...otherSeries.flatMap((s) => s.photos)];

/** English titles for Vox Icari articles, by address. New articles show up without one until it is added here. */
export const translations: Record<string, string> = {
  "jeder-fuenfte-post-staatlich-gesteuert": "Is every fifth post steered by the state?",
  "warum-gibt-es-krieg-und-frieden-tolstoj-hat-vielleicht-die-passenden-gedanken": "Why is there war and peace? Tolstoy might have the right thoughts",
  "staatsraeson-vs-voelkerrecht": "Reason of state vs. international law?",
  "woche-der-demokratie-am-fwg": "Democracy week at our school",
  "der-schulstreik-gegen-die-wehrpflicht-am-25-9": "The school strike against conscription on 25 September",
  "besetzung-vom-chlodwigplatz-protest-mal-anders": "“Occupying” Chlodwigplatz, a different kind of protest",
};
export const translate = (url: string) => translations[url.replace(/\/$/, "").split("/").pop() ?? ""];

/** Vox Icari sections in English. Unknown ones keep their German name, "Ohne Kategorie" is left out. */
const sections: Record<string, string> = {
  Politik: "Politics",
  Kultur: "Culture",
  Bildung: "Education",
  Meinung: "Opinion",
  Schule: "School",
  Schulleben: "School life",
  Umwelt: "Environment",
  Wissenschaft: "Science",
  "Ohne Kategorie": "",
};
export const sectionName = (name: string) => sections[name] ?? name;

/** What the repositories are, in my words. New ones use their description on GitHub. */
export const repoNotes: Record<string, string> = {
  hain: "Private AI assistant for Android",
  "nachhilfeb-rse": "Tutoring exchange of my school",
  procam: "RAW video camera for Android",
  zockbox: "Browser party games",
  pica: "Writing app for editorial teams on FinnOS",
  FFToolbox: "FFmpeg toolkit for the terminal",
};
/** Repositories whose address is not their name. */
export const repoNames: Record<string, string> = { "nachhilfeb-rse": "Nachhilfebörse" };
/** Public repositories that are not listed on this site. */
export const hiddenRepos = ["FinnOS", "ikarus-bleibt-zivil"];
