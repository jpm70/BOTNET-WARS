import { CardSymbol, TerritoryId } from './types';

export interface NodeIntel {
  regionRole: string;
  fact: string;
  defenseTip: string;
  keyHub: string;
}

export interface CardEduInfo {
  title: string;
  summary: string;
  realExample: string;
  mitigation: string;
}

export interface TriviaQuestion {
  id: string;
  category: string;
  question: string;
  options: [string, string, string, string];
  correctIndex: number;
  explanation: string;
}

export interface CyberEventDef {
  id: string;
  title: string;
  badge: string;
  description: string;
  lesson: string;
  effectType: 'bonus_current' | 'bonus_underdog' | 'shield_all_min' | 'bonus_random_card' | 'bonus_continent_holder' | 'free_reinforce_all';
  effectSummary: string;
  amount: number;
}

export interface GlossaryEntry {
  term: string;
  category: 'Ataque' | 'Defensa' | 'Arquitectura' | 'Juego ↔ Realidad';
  definition: string;
  gameMapping?: string;
}

export const CARD_EDU_INFO: Record<CardSymbol, CardEduInfo> = {
  bot: {
    title: 'Bot / Dispositivo Zombi',
    summary: 'Un equipo o dispositivo IoT comprometido que obedece órdenes remotas de un servidor de mando y control (C2).',
    realExample: 'Mirai (2016) infectó cientos de miles de cámaras y routers con contraseñas por defecto.',
    mitigation: 'Cambiar credenciales por defecto, actualizar firmware y aislar dispositivos IoT en VLAN.',
  },
  exploit: {
    title: 'Exploit de Vulnerabilidad',
    summary: 'Código o técnica que aprovecha un fallo de software o configuración para ganar acceso no autorizado.',
    realExample: 'EternalBlue explotó el protocolo SMBv1 de Windows propagando WannaCry en 2017.',
    mitigation: 'Gestión continua de parches, deshabilitar servicios heredados y principio de mínimo privilegio.',
  },
  rootkit: {
    title: 'Rootkit Persistente',
    summary: 'Conjunto de herramientas maliciosas diseñado para ocultarse en el sistema y mantener acceso privilegiado.',
    realExample: 'Stuxnet combinó rootkits de Windows y PLC industriales para ocultarse durante meses.',
    mitigation: 'Arranque seguro (Secure Boot), monitoreo de integridad de archivos y detección EDR en kernel.',
  },
  wild: {
    title: 'Zero-Day (Día Cero)',
    summary: 'Vulnerabilidad desconocida para el fabricante sin parche disponible en el momento del ataque.',
    realExample: 'Log4Shell (CVE-2021-44228) afectó millones de servidores Java en todo el mundo en horas.',
    mitigation: 'Arquitectura Zero Trust, segmentación estricta de red, WAF y planes de respuesta rápida.',
  },
};

export const NODE_INTEL: Record<TerritoryId, NodeIntel> = {
  alaska: {
    keyHub: 'Anchorage / Corredor Ártico',
    regionRole: 'Enlace estratégico del Pacífico Norte',
    fact: 'Conecta estaciones satelitales polares y cables submarinos hacia Asia y Canadá.',
    defenseTip: 'Proteger los nodos fronterizos reduce el radio de intrusión entre continentes.',
  },
  northwest_territory: {
    keyHub: 'Estaciones Radar / Ártico Canadiense',
    regionRole: 'Infraestructura crítica remota',
    fact: 'Sistemas industriales y telecomunicaciones remotas requieren monitoreo autónomo contra cortes.',
    defenseTip: 'Supervisa activos remotos con telemetría centralizada y enlaces redundantes.',
  },
  greenland: {
    keyHub: 'Cable Greenland Connect',
    regionRole: 'Puente submarino Norteamérica–Europa',
    fact: 'Aloja estaciones de aterrizaje de cables de fibra que unen Canadá, Islandia y Europa.',
    defenseTip: 'La redundancia geográfica evita puntos únicos de fallo (SPOF) globales.',
  },
  alberta: {
    keyHub: 'Corredor Energético OT',
    regionRole: 'Redes industriales y energía',
    fact: 'Alta densidad de redes OT/SCADA que controlan energía y transporte crítico.',
    defenseTip: 'Separa siempre las redes corporativas (IT) de las redes industriales (OT).',
  },
  ontario: {
    keyHub: 'Toronto IX (TorIX)',
    regionRole: 'Centro financiero y de intercambio',
    fact: 'TorIX es uno de los mayores puntos neutros de intercambio de tráfico (IXP) de Norteamérica.',
    defenseTip: 'Reforzar la autenticación (MFA) en banca e IXP frena el robo de credenciales.',
  },
  quebec: {
    keyHub: 'Montréal Cloud & AI',
    regionRole: 'Centros de datos hidroeléctricos',
    fact: 'Atrae granjas de servidores por su energía limpia y enlaces transatlánticos rápidos.',
    defenseTip: 'Cifra los datos en reposo y tránsito en regiones cloud multi-tenant.',
  },
  western_us: {
    keyHub: 'Silicon Valley / Seattle',
    regionRole: 'Núcleo global de Cloud e IA',
    fact: 'Concentra hiperescalares, repositorios de software y cabeceras de fibra transpacífica.',
    defenseTip: 'Un compromiso en la cadena de suministro (supply chain) impacta a miles de empresas.',
  },
  eastern_us: {
    keyHub: 'Ashburn (Data Center Alley)',
    regionRole: 'Mayor nodo mundial de tráfico Internet',
    fact: 'Una enorme proporción del tráfico mundial de Internet pasa por servidores del norte de Virginia.',
    defenseTip: 'La mitigación DDoS distribuida (Anycast) es vital en nodos troncales.',
  },
  central_america: {
    keyHub: 'Puente Canal de Panamá',
    regionRole: 'Cruce estratégico de cables marítimos',
    fact: 'Múltiples cables submarinos unen el Atlántico y el Pacífico a través del istmo.',
    defenseTip: 'Vigila las interfaces interregionales: son los vectores más atacados.',
  },
  venezuela: {
    keyHub: 'Aterrizaje Caribe–Andes',
    regionRole: 'Enlace norte de Sudamérica',
    fact: 'Punto de entrada de cables desde el Caribe y Norteamérica hacia el continente sur.',
    defenseTip: 'Aplicar listas de control de acceso (ACL) estrictas en puertas de enlace.',
  },
  peru: {
    keyHub: 'Costa del Pacífico Sur',
    regionRole: 'Corredor de fibra andino',
    fact: 'Conecta el tráfico del Pacífico suramericano con rutas submarinas hacia EE. UU.',
    defenseTip: 'Mantén copias de seguridad offline (regla 3-2-1) frente a ransomware.',
  },
  brazil: {
    keyHub: 'Fortaleza / São Paulo',
    regionRole: 'Nodo transatlántico principal del Sur',
    fact: 'Fortaleza concentra decenas de cables que cruzan hacia África y Europa (cable EllaLink).',
    defenseTip: 'Los ataques DDoS crecen exponencialmente donde abunda el ancho de banda.',
  },
  argentina: {
    keyHub: 'Buenos Aires / Las Toninas',
    regionRole: 'Aterrizaje Austral',
    fact: 'Las Toninas concentra la mayoría de las conexiones internacionales de fibra de Argentina.',
    defenseTip: 'La diversificación de proveedores ISP protege ante incidentes BGP.',
  },
  iceland: {
    keyHub: 'Reikiavik / Cables Atlántico Norte',
    regionRole: 'Hub sostenible de centros de datos',
    fact: 'Combina energía geotérmica barata con enlaces rápidos entre América y Europa.',
    defenseTip: 'El enfriamiento y la energía física también forman parte de la ciberseguridad.',
  },
  great_britain: {
    keyHub: 'Londres (LINX)',
    regionRole: 'Estación maestra transatlántica',
    fact: 'Cornualles y Londres actúan como puertas históricas de los cables entre EE. UU. y Europa.',
    defenseTip: 'Controla las fugas DNS y realiza simulacros periódicos de respuesta a incidentes.',
  },
  scandinavia: {
    keyHub: 'Estocolmo / Copenhague / Oslo',
    regionRole: 'Digitalización avanzada y ciberdefensa',
    fact: 'Líderes en centros de datos verdes, redes 5G y centros nacionales CERT.',
    defenseTip: 'Compartir inteligencia de amenazas (CTI) entre aliados multiplica la detección.',
  },
  northern_europe: {
    keyHub: 'Frankfurt (DE-CIX) / Ámsterdam (AMS-IX)',
    regionRole: 'Corazón del Internet europeo',
    fact: 'DE-CIX y AMS-IX figuran entre los mayores puntos de intercambio de tráfico del planeta.',
    defenseTip: 'La seguridad de enrutamiento BGP (RPKI) evita secuestros de tráfico masivos.',
  },
  western_europe: {
    keyHub: 'París / Madrid / Lisboa',
    regionRole: 'Puerta europea hacia África y América',
    fact: 'España y Portugal se han consolidado como hubs de cables submarinos intercontinentales.',
    defenseTip: 'La normativa europea (NIS2 / RGPD) impulsa auditorías y reporte rápido de brechas.',
  },
  southern_europe: {
    keyHub: 'Marsella / Milán / Grecia',
    regionRole: 'Encrucijada del Mediterráneo',
    fact: 'Marsella es el punto de llegada de los cables procedentes del Canal de Suez y Asia.',
    defenseTip: 'Asegura los perímetros compartidos aplicando arquitectura Zero Trust.',
  },
  ukraine: {
    keyHub: 'Europa Oriental / Kyiv',
    regionRole: 'Frontera activa de ciberdefensa',
    fact: 'Ha sido escenario de campañas históricas como NotPetya (2017) y ataques a la red eléctrica.',
    defenseTip: 'La segmentación rápida y los backups inmutables permiten recuperarse de wipers.',
  },
  north_africa: {
    keyHub: 'Magreb / Mediterráneo Occidental',
    regionRole: 'Corredor Europa–África–Brasil',
    fact: 'Conecta cables del Atlántico sur y del estrecho de Gibraltar con el interior africano.',
    defenseTip: 'Revisa los permisos de acceso remoto y VPN en sedes interconectadas.',
  },
  egypt: {
    keyHub: 'Canal de Suez / Alejandría',
    regionRole: 'Cuello de botella global de fibra',
    fact: 'Más de una decena de cables críticos cruzan Egipto uniendo Europa con Asia y África.',
    defenseTip: 'Identificar cuellos de botella físicos es esencial en continuidad de negocio.',
  },
  east_africa: {
    keyHub: 'Mombasa / Yibuti',
    regionRole: 'Puerta digital del Índico',
    fact: 'Yibuti y Mombasa enlazan África Oriental con Oriente Medio, India y el sudeste asiático.',
    defenseTip: 'Implementar monitoreo 24/7 (SOC) ayuda a detectar anomalías en horas críticas.',
  },
  congo: {
    keyHub: 'África Central',
    regionRole: 'Nexo de expansión terrestre',
    fact: 'Las rutas de fibra terrestre buscan conectar la costa atlántica con el océano Índico.',
    defenseTip: 'El endurecimiento (hardening) de dispositivos móviles protege redes en crecimiento.',
  },
  south_africa: {
    keyHub: 'Johannesburgo / Ciudad del Cabo',
    regionRole: 'Eje digital del cono sur africano',
    fact: 'Reúne grandes IXP regionales y estaciones de cables submarinos hacia ambos océanos.',
    defenseTip: 'Las auditorías periódicas detectan servicios expuestos innecesariamente.',
  },
  madagascar: {
    keyHub: 'Antananarivo / Cable EASSy',
    regionRole: 'Enlace insular del Índico',
    fact: 'Depende de enlaces submarinos de larga distancia para su conectividad global.',
    defenseTip: 'La redundancia por enlace secundario protege contra cortes imprevistos.',
  },
  ural: {
    keyHub: 'Eje Eurasia',
    regionRole: 'Puente terrestre Europa–Asia',
    fact: 'Alberga rutas terrestres de fibra que evitan el tránsito exclusivamente marítimo.',
    defenseTip: 'Controla el movimiento lateral interno mediante microsegmentación.',
  },
  siberia: {
    keyHub: 'Corredor Transiberiano de Fibra',
    regionRole: 'Autopista terrestre de baja latencia',
    fact: 'Las líneas de fibra paralelas al ferrocarril ofrecen latencias competitivas Europa–Asia.',
    defenseTip: 'La integridad física y lógica del cableado son igual de relevantes.',
  },
  yakutsk: {
    keyHub: 'Norte de Siberia Oriental',
    regionRole: 'Territorio remoto de baja densidad',
    fact: 'Su extensión geográfica dificulta la respuesta física ante interrupciones de red.',
    defenseTip: 'Automatizar alertas y respuestas (SOAR) acorta el tiempo medio de contención.',
  },
  kamchatka: {
    keyHub: 'Estrecho de Bering / Pacífico Norte',
    regionRole: 'Conexión extrema Asia–Norteamérica',
    fact: 'En el Risk clásico actúa como el único puente transpacífico directo hacia Alaska.',
    defenseTip: 'Vigila las conexiones inesperadas hacia regiones externas (egress filtering).',
  },
  irkutsk: {
    keyHub: 'Lago Baikal / Asia Central Norte',
    regionRole: 'Nexo interno asiático',
    fact: 'Cruza enlaces terrestres hacia Mongolia, China y el lejano oriente.',
    defenseTip: 'Un nodo interno mal protegido sirve de trampolín para escalar privilegios.',
  },
  mongolia: {
    keyHub: 'Ulán Bator',
    regionRole: 'Corredor de tránsito Asia Central',
    fact: 'Conecta rutas de telecomunicaciones entre el norte de Asia y el este chino.',
    defenseTip: 'Mantén inventario actualizado de todos los activos de red (CMDB).',
  },
  japan: {
    keyHub: 'Tokio / Chiba / Osaka',
    regionRole: 'Supernodo transpacífico de fibra',
    fact: 'Concentra cables de altísima capacidad que enlazan Asia Oriental con Norteamérica.',
    defenseTip: 'Los ejercicios de ciberresiliencia preparan equipos ante incidentes a gran escala.',
  },
  afghanistan: {
    keyHub: 'Encrucijada de Asia Central',
    regionRole: 'Enlace entre Eurasia y Asia del Sur',
    fact: 'Posición estratégica de transición entre redes de Oriente Medio, India y el norte.',
    defenseTip: 'Aplica principio de confianza cero en todas las fronteras entre subredes.',
  },
  china: {
    keyHub: 'Pekín / Shanghái / Shenzhen',
    regionRole: 'Mayor ecosistema de fabricación tecnológica',
    fact: 'Genera una porción masiva del hardware IoT, telecomunicaciones y usuarios globales.',
    defenseTip: 'Auditar el firmware de hardware conectado previene botnets a escala global.',
  },
  middle_east: {
    keyHub: 'Dubái / Fujairah',
    regionRole: 'Puente crítico entre Europa y Asia',
    fact: 'El estrecho de Ormuz y Fujairah concentran múltiples cables troncales del Índico.',
    defenseTip: 'Protege los sistemas de control industrial del sector energético (ICS).',
  },
  india: {
    keyHub: 'Bombay (Mumbai) / Chennai',
    regionRole: 'Potencia global de software y servicios TI',
    fact: 'Reúne cientos de millones de usuarios conectados y grandes centros SOC globales.',
    defenseTip: 'La formación contra phishing protege el eslabón humano en grandes organizaciones.',
  },
  siam: {
    keyHub: 'Singapur / Estrecho de Malaca',
    regionRole: 'Principal puerta entre el Índico y el Pacífico',
    fact: 'Singapur es uno de los hubs más conectados del mundo por cables submarinos.',
    defenseTip: 'Monitorear el tráfico saliente detecta exfiltración de datos silenciosa.',
  },
  indonesia: {
    keyHub: 'Yakarta / Batam',
    regionRole: 'Archipiélago clave del Sudeste Asiático',
    fact: 'Actúa como paso marítimo obligatorio para la mayoría de cables Asia–Oceanía.',
    defenseTip: 'Los firewalls de próxima generación (NGFW) ayudan a filtrar tráfico malicioso.',
  },
  new_guinea: {
    keyHub: 'Mar del Coral / Pacífico Sur',
    regionRole: 'Enlace hacia Australia Oriental',
    fact: 'Cables submarinos recientes conectan las islas del Pacífico con Sídney y Guam.',
    defenseTip: 'Una buena arquitectura siempre contempla rutas alternativas de recuperación.',
  },
  western_australia: {
    keyHub: 'Perth',
    regionRole: 'Aterrizaje occidental australiano',
    fact: 'Perth enlaza Australia directamente con Singapur, Indonesia y el Índico.',
    defenseTip: 'Cerrar el último acceso de un continente equivale a aislar un segmento de red.',
  },
  eastern_australia: {
    keyHub: 'Sídney / Melbourne',
    regionRole: 'Hub cloud y financiero de Oceanía',
    fact: 'Concentra las conexiones transpacíficas directas entre Oceanía, Japón y EE. UU.',
    defenseTip: 'Oceanía es fácil de defender con pocos nodos: ejemplo clásico de menor superficie de ataque.',
  },
};

export const TRIVIA_QUESTIONS: TriviaQuestion[] = [
  {
    id: 'q1',
    category: 'Amenazas',
    question: '¿Qué es una botnet?',
    options: [
      'Una red de dispositivos comprometidos controlados de forma remota',
      'Un tipo de cable submarino de fibra óptica',
      'Un algoritmo de cifrado simétrico moderno',
      'Una copia de seguridad automática en la nube',
    ],
    correctIndex: 0,
    explanation: 'Una botnet agrupa equipos infectados ("bots") dirigidos por un servidor C2 para lanzar ataques DDoS, spam o minería.',
  },
  {
    id: 'q2',
    category: 'Vulnerabilidades',
    question: '¿Por qué un fallo "Zero-Day" es especialmente peligroso?',
    options: [
      'Solo afecta a servidores antiguos de más de 10 años',
      'Es desconocido para el fabricante y no tiene parche disponible aún',
      'Borra automáticamente todos los cables de red',
      'Solo puede ocurrir los domingos a medianoche',
    ],
    correctIndex: 1,
    explanation: 'Se llama día cero porque los defensores han tenido cero días para crear o aplicar un parche oficial.',
  },
  {
    id: 'q3',
    category: 'Defensa',
    question: '¿Cuál es el objetivo principal del principio "Mínimo Privilegio"?',
    options: [
      'Dar acceso de administrador a todo el equipo para ir más rápido',
      'Conceder solo los permisos estrictamente necesarios para cada tarea',
      'Desactivar las contraseñas en redes internas',
      'Usar siempre el mismo usuario para todos los servicios',
    ],
    correctIndex: 1,
    explanation: 'Si una cuenta con privilegios mínimos se ve comprometida, el atacante tiene un impacto mucho más limitado.',
  },
  {
    id: 'q4',
    category: 'Conceptos CIA',
    question: '¿Qué significa la "I" en la tríada CIA de la ciberseguridad?',
    options: ['Internet', 'Identidad', 'Integridad', 'Inteligencia'],
    correctIndex: 2,
    explanation: 'La tríada CIA se compone de Confidencialidad, Integridad (que los datos no sean alterados sin permiso) y Disponibilidad.',
  },
  {
    id: 'q5',
    category: 'Ataques',
    question: '¿Qué busca principalmente un ataque DDoS?',
    options: [
      'Adivinar la contraseña del administrador por fuerza bruta',
      'Saturar un servicio con tráfico masivo para dejarlo inaccesible',
      'Mejorar la velocidad de respuesta del servidor DNS',
      'Cifrar el disco duro y pedir rescate en silencio',
    ],
    correctIndex: 1,
    explanation: 'Un ataque de Denegación de Servicio Distribuido (DDoS) ataca la Disponibilidad de la tríada CIA.',
  },
  {
    id: 'q6',
    category: 'Arquitectura',
    question: '¿Qué ventaja aporta la segmentación de red?',
    options: [
      'Elimina la necesidad de tener copias de seguridad',
      'Impide el movimiento lateral fácil del atacante entre áreas',
      'Hace innecesario cifrar el tráfico HTTPS',
      'Reduce a cero el número de dispositivos conectados',
    ],
    correctIndex: 1,
    explanation: 'Segmentar la red contiene los incidentes, igual que defender un único continente con pocas fronteras en el tablero.',
  },
  {
    id: 'q7',
    category: 'Defensa',
    question: '¿En qué consiste la regla 3-2-1 de copias de seguridad?',
    options: [
      '3 contraseñas, 2 firewalls y 1 antivirus',
      '3 copias de los datos, en 2 tipos de soporte distintos y 1 fuera del sitio/offline',
      '3 backups al mes, 2 al año y 1 semanal',
      '3 administradores, 2 servidores y 1 router',
    ],
    correctIndex: 1,
    explanation: 'Tener al menos 1 copia desconectada o inmutable fuera de línea es la mejor protección contra ransomware.',
  },
  {
    id: 'q8',
    category: 'Ingeniería Social',
    question: '¿Cuál es una señal clásica de un correo de phishing?',
    options: [
      'Dominio del remitente ligeramente alterado y sentido de urgencia extrema',
      'Ausencia total de enlaces o archivos adjuntos',
      'Enviado desde la intranet verificada con firma digital válida',
      'Escrito sin errores ni peticiones de datos',
    ],
    correctIndex: 0,
    explanation: 'Los atacantes simulan urgencia ("tu cuenta se cerrará hoy") para impedir que verifiques la dirección real del remitente.',
  },
  {
    id: 'q9',
    category: 'Redes',
    question: '¿Qué puerto estándar utiliza el tráfico web cifrado HTTPS?',
    options: ['22', '80', '443', '3389'],
    correctIndex: 2,
    explanation: 'HTTP usa el puerto 80, HTTPS cifra con TLS por el puerto 443, SSH usa el 22 y RDP el 3389.',
  },
  {
    id: 'q10',
    category: 'Defensa',
    question: '¿Qué es la autenticación multifactor (MFA)?',
    options: [
      'Usar una contraseña muy larga de 20 caracteres',
      'Cambiar la contraseña cada lunes',
      'Exigir dos o más factores distintos (algo que sabes, tienes o eres)',
      'Tener dos correos electrónicos distintos',
    ],
    correctIndex: 2,
    explanation: 'MFA bloquea la gran mayoría de accesos indebidos incluso cuando la contraseña ha sido filtrada.',
  },
  {
    id: 'q11',
    category: 'Malware',
    question: '¿Qué distingue a un rootkit de otros tipos de malware?',
    options: [
      'Se oculta profundamente en el sistema para ocultar su presencia',
      'Solo muestra anuncios publicitarios en el navegador',
      'Nunca requiere permisos especiales para funcionar',
      'Aumenta automáticamente la velocidad del disco',
    ],
    correctIndex: 0,
    explanation: 'Los rootkits alteran funciones del sistema operativo o kernel para hacerse invisibles a las herramientas básicas.',
  },
  {
    id: 'q12',
    category: 'Arquitectura',
    question: '¿Cuál es el lema del modelo "Zero Trust" (Confianza Cero)?',
    options: [
      'Confiar en todo el que esté dentro de la oficina',
      'Nunca confiar, verificar siempre',
      'Bloquear permanentemente el acceso a Internet',
      'Desactivar los registros de auditoría',
    ],
    correctIndex: 1,
    explanation: 'Zero Trust exige autenticar y autorizar cada solicitud, incluso si proviene de la red interna.',
  },
  {
    id: 'q13',
    category: 'Defensa',
    question: '¿Qué función cumple un SIEM en un centro SOC?',
    options: [
      'Fabricar procesadores más rápidos',
      'Recopilar, correlacionar y alertar sobre eventos de seguridad en tiempo real',
      'Reemplazar los cables submarinos dañados',
      'Crear contraseñas débiles para pruebas',
    ],
    correctIndex: 1,
    explanation: 'El SIEM centraliza logs de firewalls, servidores y endpoints para detectar patrones de ataque.',
  },
  {
    id: 'q14',
    category: 'Malware',
    question: '¿Qué hace un ransomware cuando infecta una organización?',
    options: [
      'Optimiza la base de datos SQL',
      'Cifra los archivos y exige un rescate económico para descifrarlos',
      'Crea copias de seguridad gratuitas',
      'Actualiza automáticamente los drivers de red',
    ],
    correctIndex: 1,
    explanation: 'Muchos grupos modernos también roban los datos antes de cifrarlos (doble extorsión).',
  },
  {
    id: 'q15',
    category: 'Redes',
    question: '¿Qué significa "movimiento lateral" tras una intrusión inicial?',
    options: [
      'Mover físicamente un servidor de sala',
      'Desplazarse desde un equipo comprometido hacia otros nodos internos conectados',
      'Cambiar el monitor de posición',
      'Desconectar el Wi-Fi de la empresa',
    ],
    correctIndex: 1,
    explanation: 'En el juego, fortificar usando una cadena BFS refleja exactamente cómo viaja el tráfico o acceso entre nodos conectados.',
  },
  {
    id: 'q16',
    category: 'Historia',
    question: '¿Qué famoso ataque de 2016 usó dispositivos IoT con claves por defecto para tirar servicios globales?',
    options: ['Botnet Mirai', 'Heartbleed', 'ILOVEYOU', 'Morris Worm'],
    correctIndex: 0,
    explanation: 'Mirai aprovechó millones de cámaras y routers con credenciales de fábrica como admin/admin.',
  },
];

export const CYBER_EVENTS: CyberEventDef[] = [
  {
    id: 'ev_zero_trust',
    title: 'Auditoría Zero Trust',
    badge: 'Defensa Global',
    description: 'Un endurecimiento preventivo refuerza los nodos con menor protección en toda la red.',
    lesson: 'Revisar configuraciones y elevar el nivel base de seguridad (hardening) dificulta las intrusiones.',
    effectType: 'shield_all_min',
    effectSummary: 'Los nodos propios con solo 1 bot reciben +1 bot (máx. 2 nodos por facción).',
    amount: 1,
  },
  {
    id: 'ev_mirai_surge',
    title: 'Oleada Botnet IoT',
    badge: 'Alerta C2',
    description: 'Una campaña masiva de captación de dispositivos IoT entrega nuevos bots a la facción en turno.',
    lesson: 'Los dispositivos sin parchear y con claves por defecto son el principal combustible de las botnets.',
    effectType: 'bonus_current',
    effectSummary: 'La facción activa recibe +2 bots adicionales para desplegar.',
    amount: 2,
  },
  {
    id: 'ev_underdog_patch',
    title: 'Alianza de Respuesta CERT',
    badge: 'Resiliencia',
    description: 'Equipos de respuesta comparten parches y telemetría para apoyar a la facción con menos nodos.',
    lesson: 'La cooperación entre CERTs y SOCs permite a organizaciones pequeñas resistir ataques mayores.',
    effectType: 'bonus_underdog',
    effectSummary: 'La facción activa con menos territorios recibe +3 bots en sus nodos fronterizos.',
    amount: 3,
  },
  {
    id: 'ev_cont_lock',
    title: 'Segmentación Validada',
    badge: 'Arquitectura',
    description: 'Las facciones que mantienen continentes enteros consolidan sus defensas perimetrales.',
    lesson: 'Controlar e isolar por completo un segmento de red reduce la superficie de ataque externa.',
    effectType: 'bonus_continent_holder',
    effectSummary: '+2 bots automáticos en fronteras para quien controle al menos 1 continente completo.',
    amount: 2,
  },
  {
    id: 'ev_cloud_burst',
    title: 'Expansión Cloud Multi-Región',
    badge: 'Infraestructura',
    description: 'Todas las facciones activan capacidad elástica adicional ante picos de tráfico global.',
    lesson: 'La escalabilidad elástica ayuda a absorber picos legítimos y mitigar ataques DDoS volumétricos.',
    effectType: 'free_reinforce_all',
    effectSummary: 'Cada facción activa recibe +1 bot en uno de sus nodos fronterizos.',
    amount: 1,
  },
];

export const GLOSSARY_ENTRIES: GlossaryEntry[] = [
  {
    term: 'Botnet',
    category: 'Ataque',
    definition: 'Red de equipos infectados controlados de forma coordinada por un atacante mediante canales de mando y control (C2).',
    gameMapping: 'Cada ejército o conjunto de nodos controlados por una facción representa su botnet.',
  },
  {
    term: 'Zero-Day (Día Cero)',
    category: 'Ataque',
    definition: 'Vulnerabilidad desconocida para el fabricante sin parche oficial disponible en el momento de ser explotada.',
    gameMapping: 'Las 2 cartas comodín Zero-Day permiten completar cualquier combinación de canje.',
  },
  {
    term: 'Exploit',
    category: 'Ataque',
    definition: 'Código o técnica que aprovecha un fallo de software o configuración para ejecutar acciones no autorizadas.',
    gameMapping: 'Representa una de las tres familias de Cartas de Red necesarias para reforzar.',
  },
  {
    term: 'Rootkit',
    category: 'Ataque',
    definition: 'Malware persistente diseñado para ocultarse dentro del sistema operativo y dificultar su detección.',
    gameMapping: 'Una de las cartas tácticas de red; en la realidad exige herramientas EDR e integridad de arranque.',
  },
  {
    term: 'Segmentación de Red',
    category: 'Arquitectura',
    definition: 'Dividir una red en zonas aisladas con controles estrictos en sus fronteras para frenar brechas.',
    gameMapping: 'Controlar un continente entero (bonificación +2 a +7) y blindar sus pocos accesos.',
  },
  {
    term: 'Movimiento Lateral (BFS)',
    category: 'Arquitectura',
    definition: 'Desplazamiento dentro de una red comprometida saltando entre sistemas conectados de confianza.',
    gameMapping: 'La Fase 3 (Fortificación) busca una cadena ininterrumpida de nodos propios mediante búsqueda en anchura (BFS).',
  },
  {
    term: 'Hardening / Ventaja Defensiva',
    category: 'Defensa',
    definition: 'Endurecer sistemas cerrando puertos innecesarios, aplicando parches y monitorizando accesos.',
    gameMapping: 'En el Risk oficial, todos los empates de dados favorecen siempre al defensor.',
  },
  {
    term: 'Cables Submarinos',
    category: 'Arquitectura',
    definition: 'Fibras ópticas en el lecho marino que transportan más del 95% del tráfico intercontinental de Internet.',
    gameMapping: 'Líneas discontinuas luminosas que conectan continentes (ej. Brasil ↔ África, Alaska ↔ Kamchatka).',
  },
  {
    term: 'DDoS',
    category: 'Ataque',
    definition: 'Ataque distribuido que inunda un servicio con tráfico masivo para agotar sus recursos y tumbarlo.',
    gameMapping: 'El "Ataque Blitz" concentra toda la fuerza disponible contra un único nodo objetivo.',
  },
  {
    term: 'Zero Trust',
    category: 'Defensa',
    definition: 'Modelo de seguridad basado en "nunca confiar, verificar siempre" cada acceso y transacción.',
    gameMapping: 'No dejar nodos fronterizos desprotegidos con 1 solo bot aunque estén lejos del frente principal.',
  },
  {
    term: 'MFA',
    category: 'Defensa',
    definition: 'Autenticación multifactor que añade una segunda prueba de identidad además de la contraseña.',
    gameMapping: 'Una defensa reforzada obliga al atacante a superar mayores probabilidades en combate.',
  },
  {
    term: 'SIEM / SOC',
    category: 'Defensa',
    definition: 'Centro de Operaciones de Seguridad (SOC) que correlaciona eventos mediante un SIEM en tiempo real.',
    gameMapping: 'El panel lateral HUD y el registro de combates funcionan como tu consola de visibilidad.',
  },
];
