# BOTNET WARS: Dominio Global

Juego de estrategia tipo **Risk** ambientado en un centro de operaciones de ciberseguridad (**SOC / Sala de Guerra**), desarrollado **100% en el cliente** (sin backend ni claves API externas) y listo para desplegarse en **GitHub Pages** mediante rutas relativas (`base: './'`).

---

## Características principales

- **Mapa mundial geográfico real (42 territorios):** Costas reales proyectadas con `d3-geo` (`geoNaturalEarth1`) a partir de datos vectoriales de Natural Earth (`world-atlas` + `topojson-client`), halo oceánico, retícula cartográfica y cables submarinos de fibra óptica para todas las conexiones marítimas oficiales (incluido el cruce `Alaska ↔ Kamchatka`).
- **Reglas oficiales completas de Risk:**
  - De **2 a 6 jugadores** (Humano o CPU/IA) con nombres y colores personalizables.
  - Dos modos de victoria: **Dominación Global** (42 nodos) o **Misiones Secretas** (conquistar 2 continentes, 24 nodos, 18 nodos con ≥ 2 bots, o eliminar a una facción rival).
  - Reparto inicial **automático equilibrado** o **manual por turnos**.
  - Turnos en **3 fases oficiales**: Despliegue, Ataque y Fortificación (mediante búsqueda en anchura BFS).
- **Herramientas tácticas y accesibilidad:**
  - Controles rápidos de despliegue (`+1`, `+5`, `Máx`), `Shift + Clic` (+5 bots), clic derecho para retirar 1 bot y botón **Deshacer**.
  - Estimador de **Probabilidad Blitz** por simulación Monte Carlo antes de atacar.
  - **Patrones accesibles** (texturas SVG distintas por facción) para facilitar la lectura a personas con daltonismo.
  - Zoom y desplazamiento (*pan*) suaves sobre el mapa interactivo, diseño responsivo para escritorio y móvil.
- **Capa educativa SOC integrada (opcional):**
  - **Fichas de inteligencia** en los 42 nodos con centros clave reales y consejos de defensa.
  - **Cartas de Red** con ejemplos reales (Mirai, EternalBlue/WannaCry, Stuxnet, Log4Shell) y mitigaciones.
  - **Reto SOC** opcional (16 preguntas): acierta para ganar **+1 bot extra** en tu fase de despliegue.
  - **Eventos globales** periódicos (5 escenarios con efecto en el tablero y lección real).
  - **Academia SOC (Glosario):** 12 conceptos buscables y filtrables conectados con las mecánicas del juego.
  - **Análisis SOC final** en la pantalla de victoria.
- **Audio y persistencia local:** Efectos de sonido generados con Web Audio API (sin archivos externos) y guardado automático en `localStorage`.

---

## Continentes y bonificaciones oficiales

| Continente / Región | Nodos | Bonificación por turno |
| --- | :---: | :---: |
| **Norteamérica** | 9 | `+5 bots` |
| **Sudamérica** | 4 | `+2 bots` |
| **Europa** | 7 | `+5 bots` |
| **África** | 6 | `+3 bots` |
| **Asia** | 12 | `+7 bots` |
| **Oceanía** | 4 | `+2 bots` |

### Conexiones marítimas (cables submarinos)

`Alaska ↔ Kamchatka`, `Groenlandia ↔ Islandia`, `Groenlandia ↔ Territorios del Noroeste / Ontario / Quebec`, `Islandia ↔ Gran Bretaña / Escandinavia`, `Gran Bretaña ↔ Escandinavia / Europa del Norte / Europa Occidental`, `Brasil ↔ Norte de África`, `Europa Occidental ↔ Norte de África`, `Europa del Sur ↔ Norte de África / Egipto`, `África Oriental ↔ Madagascar`, `Sudáfrica ↔ Madagascar`, `Japón ↔ Kamchatka / Mongolia`, `Sudeste Asiático ↔ Indonesia`, `Indonesia ↔ Nueva Guinea / Australia Occidental` y `Nueva Guinea ↔ Australia Occidental / Australia Oriental`.

---

## Instrucciones de juego

### 1. Configuración de la partida

Pulsa **Nueva Partida** y ajusta:
1. **Facciones (2 a 6):** nombre, color y tipo (**Humano** o **CPU / IA**).
2. **Condición de victoria:** *Dominación Global* o *Misiones Secretas*.
3. **Reparto inicial:** *Automático equilibrado* (listo para jugar) o *Manual por turnos*.
4. **Dificultad de la IA:**
   - **Básica:** decisiones más simples y conservadoras.
   - **Táctica:** refuerza fronteras, canjea cartas y busca completar continentes.
   - **APT:** prioriza amenazas críticas, ataca con mejor relación de fuerza y reposiciona reservas de forma agresiva.
5. **Opciones adicionales:** activar/desactivar el **Modo educativo SOC** y los **Patrones accesibles**.

> **Bots iniciales por jugador:** 40 (2 jug.), 35 (3 jug.), 30 (4 jug.), 25 (5 jug.) o 20 (6 jug.).

### 2. Fases de cada turno

#### Fase 1 — Despliegue (Refuerzos)
- Recibes automáticamente: `max(3, floor(nodos controlados / 3))` + bonificaciones por continentes completos.
- **Canje de Cartas de Red:** El mazo contiene 42 cartas de nodo (**Bot**, **Exploit**, **Rootkit**) y **2 comodines Zero-Day**.
  - Un set válido son **3 iguales**, **1 de cada tipo**, o cualquier trío usando **1 o 2 comodines**.
  - Recompensa progresiva: `4, 6, 8, 10, 12, 15, 20, 25...` (`+5` en cada canje posterior).
  - Si controlas el nodo de alguna carta canjeada, recibes **+2 bots extra** directamente en ese nodo.
  - Si empiezas el turno con **5 o más cartas**, el canje es obligatorio.
- Opcionalmente (en modo educativo), puedes completar un **Reto SOC** una vez por turno para sumar **+1 bot adicional**.
- Selecciona el incremento (`+1`, `+5`, `Máx`) y haz clic sobre tus nodos para desplegar todos los refuerzos.

#### Fase 2 — Ataque (Intrusión)
- Selecciona un nodo propio con **al menos 2 bots** y luego un nodo enemigo adyacente resaltado.
- En el modal de combate verás la **Probabilidad Blitz** estimada junto con el promedio de bots restantes en caso de victoria.
- Elige tirar **1, 2 o 3 dados rojos** (siempre dejando al menos 1 bot en el origen); el defensor tira **1 o 2 dados azules**.
- Los dados se comparan ordenados de mayor a menor; **los empates los gana siempre el defensor**.
- Puedes resolver ronda a ronda (**Tirar dados**) o automáticamente (**Ataque Blitz**).
- Al conquistar un nodo, elige con el deslizador cuántos bots avanzar (mínimo igual al número de dados con los que atacaste).
- Si conquistas al menos 1 territorio en tu turno, robas **1 Carta de Red** al pasar a Fortificación. Si eliminas al último nodo de un rival, te quedas con sus cartas.

#### Fase 3 — Fortificación (Rebalanceo de red)
- Una vez por turno puedes mover bots (dejando al menos 1) entre dos nodos propios conectados por una cadena ininterrumpida de territorios propios (calculada con BFS).

---

## Controles y atajos

| Acción | Control |
| --- | --- |
| Desplegar bots en fase 1 | `Clic` (usa selector `+1` / `+5` / `Máx`) o `Shift + Clic` (`+5`) |
| Retirar 1 bot recién desplegado | `Clic derecho` sobre el nodo |
| Deshacer último despliegue | Botón **Deshacer** |
| Zoom y desplazamiento del mapa | Rueda del ratón, botones `+` / `-` / centrar, o arrastrar |
| Ver ficha de inteligencia (escritorio) | Pasar el ratón sobre cualquier territorio |
| Iniciar configuración desde portada | `Enter` o `Espacio` |
| Cerrar modal activo | `Esc` |
| Silenciar / activar sonido | Tecla `M` o botón de altavoz |

> **Consejo:** Añade `?autostart=1` a la URL para iniciar directamente una partida rápida de demostración (3 facciones en modo Dominación Global).

---

## Guardado automático

El estado de la partida se guarda automáticamente en el navegador bajo la clave `botnet_wars_save_v1` de `localStorage`. Desde la pantalla de inicio podrás pulsar **Continuar Partida** en cualquier momento mientras exista una partida en curso.

---

## Requisitos, instalación y comandos

- **Node.js** 18 o superior (y `npm`).

```bash
# 1. Instalar dependencias
npm install

# 2. Iniciar servidor de desarrollo (puerto 3000)
npm run dev

# 3. Comprobar tipos TypeScript
npm run lint

# 4. Ejecutar pruebas unitarias de lógica del juego
npx tsx --test src/game/rules.test.ts

# 5. Compilar versión de producción (genera la carpeta dist/)
npm run build

# 6. Previsualizar la compilación localmente
npm run preview
```

---

## Despliegue en GitHub Pages

El proyecto ya está configurado con `base: './'` en `vite.config.ts` para funcionar correctamente tanto en un dominio raíz como en un subdirectorio (`https://<usuario>.github.io/<repositorio>/`).

### Opción recomendada: GitHub Actions

1. Crea el archivo `.github/workflows/deploy.yml` en tu repositorio:

```yaml
name: Deploy to GitHub Pages

on:
  push:
    branches: [main]

permissions:
  contents: read
  pages: write
  id-token: write

jobs:
  build:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: 20
      - run: npm install
      - run: npm run build
      - uses: actions/upload-pages-artifact@v3
        with:
          path: dist

  deploy:
    needs: build
    runs-on: ubuntu-latest
    environment:
      name: github-pages
      url: ${{ steps.deployment.outputs.page_url }}
    steps:
      - id: deployment
        uses: actions/deploy-pages@v4
```

2. En tu repositorio de GitHub ve a **Settings → Pages → Source** y selecciona **GitHub Actions**.
3. Haz push a la rama `main`: el juego se compilará y publicará automáticamente.

---

## Estructura del proyecto

```text
├── index.html                  # Entrada HTML y metadatos
├── vite.config.ts              # Configuración Vite con base: './' para GitHub Pages
├── package.json                # Dependencias y scripts
└── src/
    ├── App.tsx                 # Orquestador de pantallas, turnos, IA y modales
    ├── index.css               # Estilos globales Tailwind CSS v4 y animaciones
    ├── components/
    │   ├── WorldMap.tsx        # Mapa SVG interactivo, zoom/pan, patrones y fichas Intel
    │   ├── GameHud.tsx         # Panel lateral/inferior de control y marcador
    │   ├── TitleOverlay.tsx    # Pantalla de inicio y continuar partida
    │   ├── SetupModal.tsx      # Configuración de jugadores, modo, IA y opciones
    │   ├── CombatModal.tsx     # Combate con dados, Blitz y probabilidad en vivo
    │   ├── DiceFace.tsx        # Renderizado SVG de dados
    │   ├── CardsModal.tsx      # Mano y canje de Cartas de Red con fichas educativas
    │   ├── FortifyModal.tsx    # Transferencia de bots en rutas BFS
    │   ├── MissionModal.tsx    # Misión secreta u objetivo actual
    │   ├── GlossaryModal.tsx   # Academia SOC · Glosario buscable
    │   ├── TriviaModal.tsx     # Reto SOC (+1 bot de refuerzo)
    │   ├── EventModal.tsx      # Eventos globales periódicos
    │   └── VictoryModal.tsx    # Pantalla de victoria y análisis SOC final
    └── game/
        ├── types.ts            # Tipos de estado, facciones, cartas y misiones
        ├── mapData.ts          # 42 territorios, 6 continentes, adyacencias y colores
        ├── realGeoMap.ts       # Proyección Natural Earth y recorte geométrico de países
        ├── rules.ts            # Motor de reglas oficial de Risk y eventos
        ├── ai.ts               # Inteligencia artificial (Básica / Táctica / APT)
        ├── odds.ts             # Simulador Monte Carlo de probabilidades Blitz
        ├── education.ts        # Intel de nodos, cartas, trivia, eventos y glosario
        ├── sound.ts            # Efectos de sonido sintetizados (Web Audio API)
        ├── storage.ts          # Persistencia local en localStorage
        └── rules.test.ts       # Pruebas unitarias (node:test)
```

---

## Tecnologías

- **React 19** + **TypeScript**
- **Vite 8**
- **Tailwind CSS v4**
- **d3-geo**, **topojson-client** y **world-atlas** (cartografía offline de Natural Earth)
- **lucide-react** (iconografía)
- **Web Audio API** (sonido sintetizado sin assets externos)
