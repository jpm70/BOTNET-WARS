import type { FactionColorOption, LinkDef, RegionDef, RegionId, TerritoryDef, TerritoryId } from './types';

export const FACTION_COLORS: FactionColorOption[] = [
  { id: 'red', label: 'Rojo', hex: '#dc2626', darkHex: '#7f1d1d', lightHex: '#fca5a5' },
  { id: 'blue', label: 'Azul', hex: '#2563eb', darkHex: '#1e3a8a', lightHex: '#93c5fd' },
  { id: 'green', label: 'Verde', hex: '#16a34a', darkHex: '#14532d', lightHex: '#86efac' },
  { id: 'amber', label: 'Ámbar', hex: '#d97706', darkHex: '#78350f', lightHex: '#fcd34d' },
  { id: 'purple', label: 'Morado', hex: '#9333ea', darkHex: '#581c87', lightHex: '#d8b4fe' },
  { id: 'cyan', label: 'Cian', hex: '#0891b2', darkHex: '#164e63', lightHex: '#67e8f9' },
];

export const MAP_WIDTH = 1200;
export const MAP_HEIGHT = 640;

/** Regiones de la red: nombre, bonificación por ronda, color y posición del rótulo */
const REGION_ROWS: [RegionId, string, number, string, number, number][] = [
  ['norteamerica', 'Norteamérica', 5, '#fbbf24', 170, 130],
  ['latinoamerica', 'Latinoamérica', 3, '#f87171', 270, 618],
  ['atlantico', 'Europa Atlántica', 5, '#7dd3fc', 455, 96],
  ['interior', 'Europa Interior', 4, '#e879f9', 800, 112],
  ['africa', 'África', 2, '#fdba74', 545, 545],
  ['suez', 'Ruta de Suez', 4, '#2dd4bf', 905, 286],
  ['asia', 'Asia Oriental', 4, '#4ade80', 1010, 262],
  ['pacifico', 'Pacífico Sur', 2, '#c4b5fd', 1078, 622],
];

/** Nodos: región, posición en el mapa, lado del rótulo, papel en la red, dato y consejo de defensa */
type Side = 'b' | 't' | 'l' | 'r';
const NODE_ROWS: [TerritoryId, string, RegionId, number, number, Side, string, string, string][] = [
  ['seattle', 'Seattle', 'norteamerica', 88, 196, 'b', 'Nube y salida al Pacífico Norte', 'En su costa amarran cables que cruzan el Pacífico hasta Japón, y en la zona tienen su sede grandes proveedores de nube.', 'Revisa qué servicios en la nube son públicos: un almacén mal configurado expone datos sin que nadie ataque.'],
  ['losangeles', 'Los Ángeles', 'norteamerica', 92, 300, 'b', 'Puerta del Pacífico', 'El edificio One Wilshire reúne a cientos de operadores y conecta con cables hacia Asia, Oceanía y Chile.', 'Concentrar muchos operadores en un edificio obliga a vigilar también los accesos físicos.'],
  ['dallas', 'Dallas', 'norteamerica', 180, 306, 'b', 'Cruce terrestre del continente', 'Une por tierra las dos costas y buena parte del tráfico con México.', 'Un nodo de paso necesita rutas alternativas: si cae, arrastra a los que dependen de él.'],
  ['ashburn', 'Ashburn', 'norteamerica', 262, 246, 'r', 'Capital de los centros de datos', 'El norte de Virginia tiene la mayor concentración de centros de datos del mundo.', 'Reparte los servicios entre regiones: una avería en una sola no debería dejarte sin nada.'],
  ['miami', 'Miami', 'norteamerica', 252, 332, 'r', 'Enlace con Latinoamérica', 'Gran parte de los cables que unen Estados Unidos con el Caribe y Sudamérica llega al sur de Florida.', 'Cifra el tráfico entre sedes aunque la línea sea «tuya»: pasa por equipos de terceros.'],
  ['mexico', 'México', 'latinoamerica', 160, 374, 'b', 'Puente entre el norte y el istmo', 'Querétaro se ha convertido en uno de los grandes polos de centros de datos de la región.', 'Al crecer deprisa se olvidan equipos: mantén un inventario al día.'],
  ['panama', 'Panamá', 'latinoamerica', 236, 424, 'b', 'Paso entre dos océanos', 'Los cables cruzan el istmo por tierra para saltar del Caribe al Pacífico.', 'Un paso estrecho es un punto único de fallo: identifícalo antes de que falle.'],
  ['fortaleza', 'Fortaleza', 'latinoamerica', 390, 452, 'b', 'Cabeza de puente del Atlántico Sur', 'Es una de las ciudades del mundo con más cables submarinos: enlaza con Florida, Portugal y Angola.', 'Donde sobra ancho de banda, los ataques DDoS pegan más fuerte: prepara el filtrado con tu operador.'],
  ['saopaulo', 'São Paulo', 'latinoamerica', 366, 536, 'r', 'Gran punto de intercambio', 'IX.br en São Paulo es uno de los puntos de intercambio con más tráfico del mundo.', 'Configura filtros de rutas con quien intercambies tráfico para no propagar errores ajenos.'],
  ['valparaiso', 'Valparaíso', 'latinoamerica', 272, 562, 'l', 'Puerta del Pacífico Sur', 'Aquí llega Curie, el cable que une Chile con Los Ángeles desde 2020.', 'Los terremotos también son un riesgo de seguridad: guarda copias lejos.'],
  ['dublin', 'Dublín', 'atlantico', 476, 146, 'l', 'Nube europea junto al Atlántico', 'Los centros de datos consumen más de una quinta parte de la electricidad de Irlanda.', 'Sin luz no hay servicio: prueba los generadores y no solo las copias.'],
  ['londres', 'Londres', 'atlantico', 540, 168, 't', 'Intercambio histórico', 'LINX, uno de los primeros grandes puntos de intercambio, funciona desde 1994.', 'Lo antiguo sigue conectado: busca y retira equipos sin soporte.'],
  ['paris', 'París', 'atlantico', 562, 216, 'l', 'Cruce de Europa occidental', 'Une por tierra la costa atlántica, el Mediterráneo y Alemania.', 'Segmenta: un nodo muy conectado no debe dar acceso directo a todo lo que toca.'],
  ['bilbao', 'Bilbao', 'atlantico', 492, 248, 'l', 'Amarre de MAREA', 'A Sopelana llega MAREA, que cruza el Atlántico desde Virginia Beach desde 2018.', 'Vigila las estaciones de amarre: el punto débil de un cable suele estar en tierra.'],
  ['lisboa', 'Lisboa', 'atlantico', 452, 302, 'l', 'Encuentro de Europa, África y América', 'Por la costa portuguesa entran cables que bajan por África y EllaLink, que llega de Brasil.', 'Anota quién usa cada enlace y para qué: lo que no se conoce no se protege.'],
  ['amsterdam', 'Ámsterdam', 'interior', 606, 134, 't', 'Gran punto de intercambio', 'AMS-IX es uno de los mayores puntos de intercambio de Internet.', 'Colaborar con otros operadores ayuda a cortar un ataque cerca de su origen.'],
  ['frankfurt', 'Fráncfort', 'interior', 644, 188, 'r', 'Corazón del tráfico europeo', 'DE-CIX Frankfurt ha superado los 18 terabits por segundo.', 'Firma tus rutas con RPKI: ayuda a descartar anuncios BGP falsos.'],
  ['marsella', 'Marsella', 'interior', 612, 262, 'b', 'Puerta del Mediterráneo', 'Es la llegada a Europa de muchos cables que vienen de Asia y África por Egipto.', 'Ten contratado un segundo camino antes de necesitarlo.'],
  ['estocolmo', 'Estocolmo', 'interior', 672, 88, 'r', 'Nudo nórdico', 'Conecta los países nórdicos y bálticos con el resto de Europa.', 'Los cortes de cables del Báltico recuerdan que la red también se defiende en el mar.'],
  ['varsovia', 'Varsovia', 'interior', 734, 160, 'r', 'Salida hacia el este', 'Es el gran cruce de fibra entre Europa central y del este.', 'Practica la recuperación completa: tras un borrado masivo solo cuentan las copias que se pueden restaurar.'],
  ['dakar', 'Dakar', 'africa', 440, 384, 'l', 'Extremo occidental de África', 'Por aquí pasan los cables que bordean África desde la península ibérica.', 'Pide a tu proveedor el recorrido real de los enlaces: dos líneas pueden ir por el mismo cable.'],
  ['luanda', 'Luanda', 'africa', 632, 458, 'l', 'Cruce del Atlántico Sur', 'SACS une Angola y Brasil desde 2018, sin pasar por Europa ni Estados Unidos.', 'Una ruta directa baja la latencia y evita intermediarios, pero también hay que cifrarla.'],
  ['ciudaddelcabo', 'Ciudad del Cabo', 'africa', 668, 566, 'b', 'Vuelta a África', 'Por la zona pasan los cables que unen el Atlántico con el Índico.', 'Guarda los registros en otro sistema: es lo primero que un intruso intenta borrar.'],
  ['mombasa', 'Mombasa', 'africa', 780, 468, 'b', 'Puerta de África Oriental', 'La llegada de los primeros cables en 2009 abarató mucho Internet en la región, que dependía del satélite.', 'En redes muy móviles, el teléfono es el puesto de trabajo: actualízalo y bloquéalo igual.'],
  ['alejandria', 'Alejandría', 'suez', 742, 316, 't', 'Embudo entre Europa y Asia', 'La mayoría de los cables entre Europa y Asia atraviesa Egipto.', 'Si todo pasa por un sitio, una avería local se convierte en un problema mundial.'],
  ['yibuti', 'Yibuti', 'suez', 806, 402, 'l', 'Llave del mar Rojo', 'Está junto al estrecho de Bab el-Mandeb, por donde entran al mar Rojo los cables de Asia. En 2024 se dañaron varios.', 'Reparar un cable puede llevar semanas: el plan de continuidad debe contar con ello.'],
  ['fujairah', 'Fujairah', 'suez', 858, 342, 't', 'Amarre del Golfo', 'Concentra cables del golfo de Omán, fuera del estrecho de Ormuz.', 'Separa los sistemas industriales de la red de oficina.'],
  ['bombay', 'Bombay', 'suez', 916, 376, 'b', 'Principal entrada a la India', 'Concentra la mayor parte de los amarres de cables submarinos del país.', 'Entrena a las personas para avisar de un correo sospechoso sin miedo a la bronca.'],
  ['singapur', 'Singapur', 'asia', 980, 444, 'l', 'Paso entre el Índico y el Pacífico', 'Más de veinte cables submarinos amarran en una isla más pequeña que muchas provincias.', 'Vigila también el tráfico de salida: ahí se ve la fuga de datos.'],
  ['yakarta', 'Yakarta', 'asia', 1010, 506, 'l', 'Centro del archipiélago', 'Indonesia une miles de islas y tiene una de las mayores poblaciones conectadas.', 'Cambia las claves de fábrica: un router doméstico olvidado es un bot en potencia.'],
  ['hongkong', 'Hong Kong', 'asia', 1010, 356, 'l', 'Nudo del mar de China', 'En 2006 un terremoto junto a Taiwán rompió varios cables y dejó media Asia con Internet a medias.', 'Mide cuánto tardas en cambiar de ruta; en el papel siempre es inmediato.'],
  ['busan', 'Busan', 'asia', 1062, 300, 't', 'Entrada a Corea', 'Es el principal amarre de cables de Corea del Sur.', 'Con conexiones muy rápidas, un equipo infectado hace más daño: limita lo que cada uno puede enviar.'],
  ['tokio', 'Tokio', 'asia', 1136, 304, 'r', 'Extremo asiático del Pacífico', 'En 2011 el terremoto de Tohoku dañó varios cables, pero el tráfico siguió por otros.', 'La redundancia no evita la avería: evita que se note.'],
  ['guam', 'Guam', 'pacifico', 1128, 408, 'r', 'Isla de los cables', 'Esta isla del Pacífico es escala de muchos cables entre América, Asia y Oceanía.', 'Un sitio pequeño puede ser crítico: clasifica por importancia y no por tamaño.'],
  ['perth', 'Perth', 'pacifico', 1022, 584, 'l', 'Salida de Australia al Índico', 'Desde aquí parte Australia Singapore Cable, en servicio desde 2018.', 'Si solo queda una persona que sabe hacerlo, también es un punto único de fallo. Documenta.'],
  ['sidney', 'Sídney', 'pacifico', 1138, 578, 'b', 'Principal nodo de Oceanía', 'La ley australiana protege las zonas donde amarran sus cables: ahí no se puede fondear ni arrastrar redes.', 'Avisar de por dónde pasa un cable evita más cortes que esconderlo.'],
];

/**
 * Enlaces del tablero. Los submarinos llevan el nombre de un cable que sigue esa ruta;
 * el trazado es esquemático y no incluye todos los cables que existen.
 */
const LINK_ROWS: [TerritoryId, TerritoryId, string?][] = [
  ['seattle', 'losangeles'], ['seattle', 'ashburn'], ['losangeles', 'dallas'], ['dallas', 'ashburn'], ['dallas', 'miami'], ['ashburn', 'miami'],
  ['seattle', 'tokio', 'Pacific Crossing-1'], ['losangeles', 'sidney', 'Southern Cross NEXT'], ['losangeles', 'valparaiso', 'Curie'],
  ['ashburn', 'dublin', 'AEC-1'], ['ashburn', 'bilbao', 'MAREA'], ['dallas', 'mexico'], ['miami', 'panama', 'ARCOS'], ['miami', 'fortaleza', 'Monet'],
  ['mexico', 'panama'], ['panama', 'valparaiso', 'SAC'], ['valparaiso', 'saopaulo'], ['saopaulo', 'fortaleza', 'Monet'],
  ['fortaleza', 'lisboa', 'EllaLink'], ['fortaleza', 'luanda', 'SACS'],
  ['dublin', 'londres', 'cables del mar de Irlanda'], ['londres', 'paris', 'cables del canal de la Mancha'], ['paris', 'bilbao'], ['bilbao', 'lisboa'],
  ['londres', 'amsterdam', 'cables del mar del Norte'], ['paris', 'frankfurt'], ['paris', 'marsella'], ['lisboa', 'dakar', 'ACE'],
  ['amsterdam', 'frankfurt'], ['amsterdam', 'estocolmo'], ['estocolmo', 'varsovia'], ['frankfurt', 'varsovia'], ['frankfurt', 'marsella'],
  ['marsella', 'alejandria', 'IMEWE'], ['varsovia', 'fujairah'],
  ['dakar', 'luanda', 'SAT-3'], ['luanda', 'ciudaddelcabo', 'SAT-3'], ['ciudaddelcabo', 'mombasa', '2Africa'], ['mombasa', 'yibuti', 'EASSy'], ['mombasa', 'bombay', 'SEACOM'],
  ['alejandria', 'yibuti', 'AAE-1'], ['yibuti', 'fujairah', 'AAE-1'], ['fujairah', 'bombay', 'IMEWE'], ['bombay', 'singapur', 'SEA-ME-WE 4'],
  ['singapur', 'yakarta', 'ASC'], ['singapur', 'hongkong', 'ASE'], ['hongkong', 'busan', 'APG'], ['hongkong', 'tokio', 'ASE'], ['busan', 'tokio', 'KJCN'],
  ['yakarta', 'perth', 'ASC'], ['yakarta', 'guam', 'Bifrost'], ['tokio', 'guam', 'AJC'], ['guam', 'sidney', 'AJC'], ['perth', 'sidney'],
];

export const linkId = (a: TerritoryId, b: TerritoryId): string => (a < b ? `${a}|${b}` : `${b}|${a}`);

export const LINKS: LinkDef[] = LINK_ROWS.map(([from, to, cable]) => ({
  id: linkId(from, to),
  from,
  to,
  cable: cable ?? null,
  /** Cruza el borde del mapa por el Pacífico */
  wraps: (from === 'seattle' && to === 'tokio') || (from === 'losangeles' && to === 'sidney'),
}));

export const LINK_BY_ID = new Map(LINKS.map((l) => [l.id, l]));

export const TERRITORY_LIST: TerritoryDef[] = NODE_ROWS.map(([id, name, region, x, y, side, role, fact, tip]) => ({
  id, name, region, x, y, side, role, fact, tip,
  neighbors: LINKS.flatMap((l) => (l.from === id ? [l.to] : l.to === id ? [l.from] : [])),
}));

export const TERRITORY_IDS: TerritoryId[] = TERRITORY_LIST.map((t) => t.id);
export const TERRITORIES = Object.fromEntries(TERRITORY_LIST.map((t) => [t.id, t])) as Record<TerritoryId, TerritoryDef>;

export const REGION_LIST: RegionDef[] = REGION_ROWS.map(([id, name, bonus, color, labelX, labelY]) => ({
  id, name, bonus, color, labelX, labelY,
  territories: TERRITORY_LIST.filter((t) => t.region === id).map((t) => t.id),
}));
export const REGIONS = Object.fromEntries(REGION_LIST.map((r) => [r.id, r])) as Record<RegionId, RegionDef>;

/** Vecinos de un nodo, sin contar el enlace averiado si lo hay */
export function neighborsOf(id: TerritoryId, cut?: string | null): TerritoryId[] {
  const all = TERRITORIES[id].neighbors;
  return cut ? all.filter((n) => linkId(id, n) !== cut) : all;
}
