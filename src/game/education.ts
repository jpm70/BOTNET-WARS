import type { CardSymbol } from './types';

export const CARD_INFO: Record<CardSymbol, { title: string; summary: string; example: string; defense: string }> = {
  bot: {
    title: 'Bot',
    summary: 'Equipo infectado que obedece órdenes a distancia sin que su dueño lo note.',
    example: 'En 2016, Mirai reunió cientos de miles de cámaras y routers con claves de fábrica.',
    defense: 'Cambiar las claves por defecto, actualizar y separar los dispositivos IoT del resto de la red.',
  },
  exploit: {
    title: 'Exploit',
    summary: 'Código o técnica que aprovecha un fallo concreto para entrar o conseguir permisos.',
    example: 'EternalBlue aprovechaba un fallo de Windows; con él se extendió WannaCry en 2017.',
    defense: 'Instalar los parches pronto y apagar los servicios que no se usan.',
  },
  rootkit: {
    title: 'Rootkit',
    summary: 'Programa que se esconde dentro del sistema para mantener el control.',
    example: 'Stuxnet ocultaba sus cambios para que los operarios vieran valores normales.',
    defense: 'Arranque seguro, control de integridad y, ante la duda, reinstalar desde cero.',
  },
  wild: {
    title: 'Día cero',
    summary: 'Fallo para el que todavía no hay parche. En el juego es un comodín.',
    example: 'Log4Shell (2021) se empezó a explotar antes de que la mayoría pudiera corregirlo.',
    defense: 'Varias capas: segmentar, limitar permisos y vigilar lo que se sale de lo normal.',
  },
};

export interface CyberEventDef {
  id: string;
  title: string;
  description: string;
  lesson: string;
  effectType:
    | 'bonus_current'
    | 'bonus_underdog'
    | 'shield_all_min'
    | 'bonus_region_holder'
    | 'free_reinforce_all'
    | 'cut_link'
    | 'lose_biggest';
  effectSummary: string;
  amount: number;
}

export const CYBER_EVENTS: CyberEventDef[] = [
  {
    id: 'ev_cable',
    title: 'Cable averiado',
    description: 'Un ancla arrastra un cable submarino y lo parte.',
    lesson: 'La mayoría de las averías son accidentes de pesca o anclas. Si hay otra ruta, el tráfico sigue.',
    effectType: 'cut_link',
    effectSummary: 'un enlace submarino deja de funcionar hasta que acabe la ronda',
    amount: 0,
  },
  {
    id: 'ev_takedown',
    title: 'Operación policial',
    description: 'Una operación internacional desvía el servidor de control y limpia equipos infectados.',
    lesson: 'Cooperar entre países permite desmontar botnets enteras y avisar a las víctimas.',
    effectType: 'lose_biggest',
    effectSummary: 'el nodo con más bots pierde hasta 3',
    amount: 3,
  },
  {
    id: 'ev_hardening',
    title: 'Campaña de bastionado',
    description: 'Los nodos con menos protección reciben una revisión.',
    lesson: 'Subir el nivel mínimo de todos protege más que reforzar mucho uno solo.',
    effectType: 'shield_all_min',
    effectSummary: 'cada facción refuerza con 1 bot hasta dos de sus nodos que solo tenían uno',
    amount: 1,
  },
  {
    id: 'ev_iot',
    title: 'Oleada de dispositivos IoT',
    description: 'Miles de cámaras y routers sin actualizar quedan al descubierto.',
    lesson: 'Los aparatos con claves de fábrica son el principal combustible de las botnets.',
    effectType: 'bonus_current',
    effectSummary: 'la facción con el turno recibe 2 bots más para desplegar',
    amount: 2,
  },
  {
    id: 'ev_cert',
    title: 'Ayuda entre equipos de respuesta',
    description: 'Varios equipos comparten avisos con quien peor lo está pasando.',
    lesson: 'Los CERT comparten indicadores para que un ataque a uno proteja a los demás.',
    effectType: 'bonus_underdog',
    effectSummary: 'la facción con menos nodos recibe 3 bots en una frontera',
    amount: 3,
  },
  {
    id: 'ev_segment',
    title: 'Segmentación comprobada',
    description: 'Una auditoría confirma que las regiones completas están bien separadas.',
    lesson: 'Dividir la red en zonas con pocas entradas limita hasta dónde llega un intruso.',
    effectType: 'bonus_region_holder',
    effectSummary: 'quien controle una región completa recibe 2 bots en una frontera',
    amount: 2,
  },
  {
    id: 'ev_cloud',
    title: 'Capacidad extra en la nube',
    description: 'Todas las facciones activan recursos adicionales.',
    lesson: 'Poder crecer en minutos ayuda a absorber picos, también los de un DDoS.',
    effectType: 'free_reinforce_all',
    effectSummary: 'cada facción recibe 1 bot en una frontera',
    amount: 1,
  },
];

export interface GlossaryEntry {
  term: string;
  category: 'Ataque' | 'Defensa' | 'Red';
  definition: string;
  inGame?: string;
}

export const GLOSSARY: GlossaryEntry[] = [
  { term: 'Botnet', category: 'Ataque', definition: 'Red de equipos infectados que obedecen a un mismo atacante.', inGame: 'los bots de cada facción repartidos por sus nodos.' },
  { term: 'Mando y control (C2)', category: 'Ataque', definition: 'Servidor desde el que se envían órdenes a los equipos infectados.' },
  { term: 'DDoS', category: 'Ataque', definition: 'Ataque que satura un servicio con tráfico desde muchos equipos a la vez.' },
  { term: 'Exploit', category: 'Ataque', definition: 'Código o técnica que aprovecha un fallo concreto.', inGame: 'una de las tres familias de cartas.' },
  { term: 'Rootkit', category: 'Ataque', definition: 'Programa que se oculta en el sistema para conservar el control.', inGame: 'una de las tres familias de cartas.' },
  { term: 'Día cero', category: 'Ataque', definition: 'Fallo que todavía no tiene parche.', inGame: 'las dos cartas comodín.' },
  { term: 'Movimiento lateral', category: 'Ataque', definition: 'Pasar de un equipo tomado a otros de la misma red.', inGame: 'cada conquista desde un nodo vecino.' },
  { term: 'Secuestro BGP', category: 'Ataque', definition: 'Anunciar como propias las direcciones de otra red para atraer su tráfico.' },
  { term: 'Segmentación', category: 'Defensa', definition: 'Dividir la red en zonas con pocas entradas vigiladas.', inGame: 'controlar una región entera y defender solo sus fronteras.' },
  { term: 'Bastionado', category: 'Defensa', definition: 'Quitar lo que sobra de un equipo y configurar bien lo demás.', inGame: 'los empates de dados los gana la defensa.' },
  { term: 'Zero Trust', category: 'Defensa', definition: 'Comprobar cada acceso, aunque venga de dentro de la red.' },
  { term: 'MFA', category: 'Defensa', definition: 'Pedir dos pruebas de identidad de distinto tipo, como una clave y una llave física.' },
  { term: 'SOC', category: 'Defensa', definition: 'Equipo que vigila la seguridad y responde a los incidentes.' },
  { term: 'SIEM', category: 'Defensa', definition: 'Sistema que reúne registros de muchos equipos y avisa de lo sospechoso.' },
  { term: 'CERT', category: 'Defensa', definition: 'Equipo de respuesta a incidentes que ayuda y avisa a otras organizaciones. En España, INCIBE-CERT y CCN-CERT.' },
  { term: 'Sinkhole', category: 'Defensa', definition: 'Desviar los equipos infectados a un servidor controlado para dejarlos sin órdenes.' },
  { term: 'RPKI', category: 'Defensa', definition: 'Firma que permite comprobar quién puede anunciar cada red en Internet.' },
  { term: 'Cable submarino', category: 'Red', definition: 'Fibra óptica tendida en el fondo del mar. Lleva casi todo el tráfico entre continentes.', inGame: 'las líneas discontinuas del mapa.' },
  { term: 'Punto de intercambio (IXP)', category: 'Red', definition: 'Lugar donde muchas redes se conectan entre sí directamente.' },
  { term: 'BGP', category: 'Red', definition: 'Protocolo con el que las redes se anuncian qué rutas conocen.' },
  { term: 'Redundancia', category: 'Red', definition: 'Tener otra ruta u otro equipo listo para cuando falle el primero.', inGame: 'tener dos caminos entre tus nodos cuando se avería un cable.' },
  { term: 'Punto único de fallo', category: 'Red', definition: 'Pieza que, si cae, deja sin servicio a todo lo demás.' },
];
