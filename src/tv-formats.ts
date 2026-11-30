/** Pilot catalogue of TV formats. One row is one national adaptation, not a season. */
export type TvVersion = {title: string; country: string; countryEs: string; year: number | null; url: string; variant?: string; spinoff?: boolean};
export type TvFormat = {id: string; title: string; titleEs?: string; origin: string; originEs: string; originNote?: {en: string; es: string}; summary?: {en: string; es: string}; kind: 'reality' | 'talent' | 'cooking' | 'dating' | 'quiz'; source: string; versions: TvVersion[]};
/** Stable artwork ID; never based on translated interface text. */
export const tvVersionId = (formatId: string, country: string, variant?: string) => `tv--${formatId}--${country.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')}${variant ? `--${variant}` : ''}`;
/** Co-produced adaptations can belong to more than one country. */
export const versionCountries = (version: TvVersion) => version.country.split(' / ');
export const TV_SUMMARIES: Record<string, {en: string; es: string}> = {
  'big-brother': {en: 'Contestants live together under observation and face evictions.', es: 'Los concursantes conviven bajo observación y se enfrentan a expulsiones.'},
  'the-voice': {en: 'Singers compete through blind auditions and coached performances.', es: 'Cantantes compiten mediante audiciones a ciegas y actuaciones con sus coaches.'},
  masterchef: {en: 'Amateur cooks compete in a series of culinary challenges.', es: 'Cocineros aficionados compiten en distintas pruebas culinarias.'},
  survivor: {en: 'Contestants face survival challenges and eliminations in remote locations.', es: 'Los concursantes afrontan pruebas de supervivencia y eliminaciones en lugares remotos.'},
  'temptation-island': {en: 'Couples test their relationships while spending time apart.', es: 'Varias parejas ponen a prueba su relación mientras conviven separadas.'},
  'love-island': {en: 'Single contestants form couples while living together in a villa.', es: 'Participantes solteros forman parejas mientras conviven en una villa.'},
  'got-talent': {en: 'Performers with varied talents compete before judges and audiences.', es: 'Artistas de distintas disciplinas compiten ante un jurado y el público.'},
  'masked-singer': {en: 'Masked celebrities sing while a panel tries to guess their identities.', es: 'Famosos actúan con máscaras mientras un panel intenta descubrir quiénes son.'},
  millionaire: {en: 'Contestants answer multiple-choice questions for increasing prizes.', es: 'Los concursantes responden preguntas con varias opciones por premios crecientes.'},
};
export const TV_FORMATS: TvFormat[] = [
  {id: 'big-brother', title: 'Big Brother', titleEs: 'Gran Hermano', origin: 'Netherlands', originEs: 'Países Bajos', kind: 'reality', source: 'https://www.banijay.com/our-brands/', versions: [
    {title: 'Big Brother', country: 'Netherlands', countryEs: 'Países Bajos', year: 1999, url: 'https://en.wikipedia.org/wiki/Big_Brother_(Dutch_TV_series)'},
    {title: 'Gran Hermano', country: 'Spain', countryEs: 'España', year: 2000, url: 'https://en.wikipedia.org/wiki/Gran_Hermano_(Spanish_TV_series)'},
    {title: 'Big Brother', country: 'United Kingdom', countryEs: 'Reino Unido', year: 2000, url: 'https://en.wikipedia.org/wiki/Big_Brother_(British_TV_series)'},
    {title: 'Big Brother Brasil', country: 'Brazil', countryEs: 'Brasil', year: 2002, url: 'https://en.wikipedia.org/wiki/Big_Brother_Brasil'},
  ]},
  {id: 'the-voice', title: 'The Voice', titleEs: 'La Voz', origin: 'Netherlands', originEs: 'Países Bajos', kind: 'talent', source: 'https://www.itvstudios.com/create-and-produce', versions: [
    {title: 'The Voice of Holland', country: 'Netherlands', countryEs: 'Países Bajos', year: 2010, url: 'https://en.wikipedia.org/wiki/The_Voice_of_Holland'},
    {title: 'The Voice', country: 'United States', countryEs: 'Estados Unidos', year: 2011, url: 'https://en.wikipedia.org/wiki/The_Voice_(American_TV_series)'},
    {title: 'The Voice UK', country: 'United Kingdom', countryEs: 'Reino Unido', year: 2012, url: 'https://en.wikipedia.org/wiki/The_Voice_UK'},
    {title: 'La Voz', country: 'Spain', countryEs: 'España', year: 2012, url: 'https://en.wikipedia.org/wiki/La_Voz_(Spanish_TV_series)'},
  ]},
  {id: 'masterchef', title: 'MasterChef', origin: 'United Kingdom', originEs: 'Reino Unido', kind: 'cooking', source: 'https://www.banijay.com/our-brands/', versions: [
    {title: 'MasterChef', country: 'United Kingdom', countryEs: 'Reino Unido', year: 1990, url: 'https://en.wikipedia.org/wiki/MasterChef_(British_TV_series)'},
    {title: 'MasterChef Australia', country: 'Australia', countryEs: 'Australia', year: 2009, url: 'https://en.wikipedia.org/wiki/MasterChef_Australia'},
    {title: 'MasterChef', country: 'United States', countryEs: 'Estados Unidos', year: 2010, url: 'https://en.wikipedia.org/wiki/MasterChef_(American_TV_series)'},
    {title: 'MasterChef', country: 'Spain', countryEs: 'España', year: 2013, url: 'https://en.wikipedia.org/wiki/MasterChef_(Spanish_TV_series)'},
  ]},
  {id: 'survivor', title: 'Survivor', titleEs: 'Supervivientes', origin: 'United Kingdom', originEs: 'Reino Unido', originNote: {en: 'Created in the UK; first broadcast in Sweden.', es: 'Creado en Reino Unido; emitido por primera vez en Suecia.'}, kind: 'reality', source: 'https://banijayuk.com/survivor-will-land-on-bbc-one-and-bbc-iplayer-in-2023/', versions: [
    {title: 'Expedition Robinson', country: 'Sweden', countryEs: 'Suecia', year: 1997, url: 'https://en.wikipedia.org/wiki/Expedition_Robinson_(Swedish_TV_series)'},
    {title: 'Survivor', country: 'United States', countryEs: 'Estados Unidos', year: 2000, url: 'https://en.wikipedia.org/wiki/Survivor_(American_TV_series)'},
    {title: 'Koh-Lanta', country: 'France', countryEs: 'Francia', year: 2001, url: 'https://en.wikipedia.org/wiki/Koh-Lanta'},
    {title: 'Survivor South Africa', country: 'South Africa', countryEs: 'Sudáfrica', year: 2006, url: 'https://en.wikipedia.org/wiki/Survivor_South_Africa'},
    {title: 'Supervivientes', country: 'Spain', countryEs: 'España', year: 2006, url: 'https://es.wikipedia.org/wiki/Supervivientes_(programa_de_televisi%C3%B3n)'},
  ]},
  {id: 'temptation-island', title: 'Temptation Island', titleEs: 'La isla de las tentaciones', origin: 'United States', originEs: 'Estados Unidos', kind: 'dating', source: 'https://www.banijay.com/blog/2024/01/03/banijay-productions-france-seduces-w9-with-temptation-island-comeback/', versions: [
    {title: 'Temptation Island', country: 'United States', countryEs: 'Estados Unidos', year: 2001, url: 'https://en.wikipedia.org/wiki/Temptation_Island_(TV_series)'},
    {title: 'Temptation Island', country: 'Netherlands / Belgium', countryEs: 'Países Bajos / Bélgica', year: 2002, url: 'https://en.wikipedia.org/wiki/Temptation_Island_(Dutch_and_Belgian_TV_series)'},
    {title: 'Temptation Island', country: 'Italy', countryEs: 'Italia', year: 2005, url: 'https://it.wikipedia.org/wiki/Temptation_Island_(Italia)'},
    {title: 'La isla de las tentaciones', country: 'Spain', countryEs: 'España', year: 2020, url: 'https://es.wikipedia.org/wiki/La_isla_de_las_tentaciones'},
  ]},
  {id: 'love-island', title: 'Love Island', origin: 'United Kingdom', originEs: 'Reino Unido', kind: 'dating', source: 'https://www.itvstudios.com/create-and-produce', versions: [
    {title: 'Love Island', country: 'United Kingdom', countryEs: 'Reino Unido', year: 2015, url: 'https://en.wikipedia.org/wiki/Love_Island_(2015_TV_series)'},
    {title: 'Love Island', country: 'Germany', countryEs: 'Alemania', year: 2017, url: 'https://en.wikipedia.org/wiki/Love_Island_(German_TV_series)'},
    {title: 'Love Island Australia', country: 'Australia', countryEs: 'Australia', year: 2018, url: 'https://en.wikipedia.org/wiki/Love_Island_Australia'},
    {title: 'Love Island USA', country: 'United States', countryEs: 'Estados Unidos', year: 2019, url: 'https://en.wikipedia.org/wiki/Love_Island_(American_TV_series)'},
  ]},
  {id: 'got-talent', title: 'Got Talent', origin: 'United Kingdom', originEs: 'Reino Unido', originNote: {en: 'Developed in the UK; first broadcast in the US.', es: 'Desarrollado en Reino Unido; emitido por primera vez en Estados Unidos.'}, kind: 'talent', source: 'https://en.wikipedia.org/wiki/Got_Talent', versions: [
    {title: "America's Got Talent", country: 'United States', countryEs: 'Estados Unidos', year: 2006, url: 'https://en.wikipedia.org/wiki/America%27s_Got_Talent'},
    {title: 'La France a un incroyable talent', country: 'France', countryEs: 'Francia', year: 2006, url: 'https://en.wikipedia.org/wiki/La_France_a_un_incroyable_talent'},
    {title: "Britain's Got Talent", country: 'United Kingdom', countryEs: 'Reino Unido', year: 2007, url: 'https://en.wikipedia.org/wiki/Britain%27s_Got_Talent'},
    {title: 'Got Talent España', country: 'Spain', countryEs: 'España', year: 2016, url: 'https://www.mediaset.es/comunicacion/television/telecinco/20260212/got-talent-espana-cumple-anos_18_018336366.html'},
  ]},
  {id: 'masked-singer', title: 'The Masked Singer', titleEs: 'Mask Singer', origin: 'South Korea', originEs: 'Corea del Sur', kind: 'talent', source: 'https://groupe-tf1.fr/sites/default/files/communiques/cp_the_mask_singer_uk.pdf', versions: [
    {title: 'King of Mask Singer', country: 'South Korea', countryEs: 'Corea del Sur', year: 2015, url: 'https://en.wikipedia.org/wiki/King_of_Mask_Singer'},
    {title: 'The Masked Singer', country: 'United States', countryEs: 'Estados Unidos', year: 2019, url: 'https://en.wikipedia.org/wiki/The_Masked_Singer_(American_TV_series)'},
    {title: 'The Masked Singer', country: 'United Kingdom', countryEs: 'Reino Unido', year: 2020, url: 'https://en.wikipedia.org/wiki/The_Masked_Singer_(British_TV_series)'},
    {title: 'Mask Singer: adivina quién canta', country: 'Spain', countryEs: 'España', year: 2020, url: 'https://es.wikipedia.org/wiki/Mask_Singer:_adivina_qui%C3%A9n_canta'},
  ]},
  {id: 'millionaire', title: 'Who Wants to Be a Millionaire?', titleEs: '¿Quién quiere ser millonario?', origin: 'United Kingdom', originEs: 'Reino Unido', kind: 'quiz', source: 'https://www.guinnessworldrecords.com/world-records/542185-most-international-versions-for-a-television-quiz-format', versions: [
    {title: 'Who Wants to Be a Millionaire?', country: 'United Kingdom', countryEs: 'Reino Unido', year: 1998, url: 'https://en.wikipedia.org/wiki/Who_Wants_to_Be_a_Millionaire%3F_(British_game_show)'},
    {title: 'Who Wants to Be a Millionaire', country: 'United States', countryEs: 'Estados Unidos', year: 1999, url: 'https://en.wikipedia.org/wiki/Who_Wants_to_Be_a_Millionaire_(American_game_show)'},
    {title: '¿Quién quiere ser millonario?', country: 'Spain', countryEs: 'España', year: 1999, url: 'https://elpais.com/diario/2005/07/25/radiotv/1122242403_850215.html'},
    {title: 'Kaun Banega Crorepati', country: 'India', countryEs: 'India', year: 2000, url: 'https://en.wikipedia.org/wiki/Kaun_Banega_Crorepati'},
  ]},
  {id: 'naked-and-afraid', title: 'Naked and Afraid', titleEs: 'Aventura en pelotas', origin: 'United States', originEs: 'Estados Unidos', kind: 'reality', source: 'https://press-spain.max.com/post/pekin-express-naked-attraction-y-aventura-en-pelotas-primeros-fo', summary: {en: 'Survival challenges in remote locations, without clothing or usual supplies.', es: 'Pruebas de supervivencia en lugares remotos, sin ropa ni suministros habituales.'}, versions: [
    {title: 'Naked and Afraid', country: 'United States', countryEs: 'Estados Unidos', year: 2013, url: 'https://en.wikipedia.org/wiki/Naked_and_Afraid'},
    {title: 'Largados e Pelados Brasil', country: 'Brazil', countryEs: 'Brasil', year: 2021, url: 'https://tv.apple.com/br/show/largados-e-pelados-brasil/umc.cmc.100twtghmfp41zh9w4ya22d9m'},
    {title: 'Aventura en pelotas España', country: 'Spain', countryEs: 'España', year: 2025, url: 'https://elpais.com/television/2025-01-13/aventura-en-pelotas-sendas-secretas-de-un-perroflauta.html'},
    {title: 'Naked and Afraid XL', country: 'United States', countryEs: 'Estados Unidos', year: 2015, variant: 'xl', spinoff: true, url: 'https://en.wikipedia.org/wiki/Naked_and_Afraid_XL'},
    {title: 'Naked and Afraid: Last One Standing', country: 'United States', countryEs: 'Estados Unidos', year: 2023, variant: 'last-one-standing', spinoff: true, url: 'https://press.wbd.com/na/media-release/discovery-channel/its-winner-takes-all-brand-new-series-naked-and-afraid-last-one-standing-premiering'},
    {title: 'Naked and Afraid: Castaways', country: 'United States', countryEs: 'Estados Unidos', year: 2023, variant: 'castaways', spinoff: true, url: 'https://press.wbd.com/us/media-release/discovery-channels-naked-and-afraid-castaways-premieres-sunday-july-30-8pm-etpt?language_content_entity=en'},
  ]},
  {id: 'adam-looking-for-eve', title: 'Adam Looking for Eve', titleEs: 'Adán y Eva', origin: 'Netherlands', originEs: 'Países Bajos', kind: 'dating', source: 'https://c21media.net/marketplace/c21media/adam-looking-for-eve', summary: {en: 'A dating format in which participants meet without clothing on an island.', es: 'Un formato de citas en el que los participantes se conocen sin ropa en una isla.'}, versions: [
    {title: 'Adam zkt. Eva', country: 'Netherlands', countryEs: 'Países Bajos', year: 2014, url: 'https://en.wikipedia.org/wiki/Adam_Zkt._Eva'},
    {title: 'Adam sucht Eva', country: 'Germany', countryEs: 'Alemania', year: 2014, url: 'https://plus.rtl.de/adam-sucht-eva-p_9270'},
    {title: 'Adán y Eva', country: 'Spain', countryEs: 'España', year: 2014, url: 'https://en.wikipedia.org/wiki/Adam_Zkt._Eva'},
    {title: 'Adam recherche Ève', country: 'France', countryEs: 'Francia', year: 2015, url: 'https://en.wikipedia.org/wiki/Adam_Zkt._Eva'},
  ]},
  {id: 'naked-attraction', title: 'Naked Attraction', origin: 'United Kingdom', originEs: 'Reino Unido', kind: 'dating', source: 'https://www.channel4.com/press/news/c4-commissions-unique-studio-based-dating-series-naked-attraction', summary: {en: 'A dating game in which participants are revealed gradually before a choice.', es: 'Un concurso de citas en el que los participantes se van descubriendo progresivamente antes de la elección.'}, versions: [
    {title: 'Naked Attraction', country: 'United Kingdom', countryEs: 'Reino Unido', year: 2016, url: 'https://www.channel4.com/press/news/c4-commissions-unique-studio-based-dating-series-naked-attraction'},
    {title: 'Naked Attraction – Dating hautnah', country: 'Germany', countryEs: 'Alemania', year: 2017, url: 'https://plus.rtl.de/naked-attraction-dating-hautnah-p_6342'},
    {title: 'Naked Attraction Suomi', country: 'Finland', countryEs: 'Finlandia', year: 2020, url: 'https://en.wikipedia.org/wiki/Naked_Attraction'},
    {title: 'Naked Attraction Italia', country: 'Italy', countryEs: 'Italia', year: 2021, url: 'https://en.wikipedia.org/wiki/Naked_Attraction'},
    {title: 'Naked Attraction España', country: 'Spain', countryEs: 'España', year: 2024, url: 'https://press-spain.max.com/post/pekin-express-naked-attraction-y-aventura-en-pelotas-primeros-fo'},
  ]},
];

/** Look up an internal detail link independently of the active filters. */
export function findTvVersion(id: string) {
  for (const format of TV_FORMATS) {
    const version = format.versions.find(item => tvVersionId(format.id, item.country, item.variant) === id);
    if (version) return {format, version};
  }
  return undefined;
}
