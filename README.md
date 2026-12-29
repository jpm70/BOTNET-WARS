<p align="center"><img src="public/logo.png" alt="Un Fantasma en el Sistema" width="110"></p>

# GhostNodos

Juego de estrategia por turnos sobre un mapa inspirado en los cables de Internet. De 2 a 6 facciones, personas o CPU, en la misma pantalla.

**[Jugar en el navegador](https://unfantasmaenelsistema.github.io/GhostNodos/)** · sin instalar nada y sin registro

![Mapa durante un ataque desde París](docs/screenshots/juego.png)

| Combate | Cartas | Móvil |
| --- | --- | --- |
| ![Combate con dados](docs/screenshots/combate.png) | ![Canje de cartas](docs/screenshots/cartas.png) | ![Partida en un móvil](docs/screenshots/movil.png) |

## Cómo se juega

1. **Despliegue.** Recibes un bot por cada tres nodos (mínimo 3) y más por cada región completa. Tocas tus nodos para colocarlos.
2. **Ataque.** Desde un nodo con 2 bots o más, a un vecino enemigo. Se comparan los dados más altos y el empate es de la defensa. Puedes tirar una vez o atacar hasta el final.
3. **Traslado.** Mueves bots una vez entre dos nodos tuyos conectados.

Si conquistas algún nodo, te llevas una carta. Tres iguales, una de cada tipo o un grupo con comodín se canjean por bots.

Se gana controlando los 36 nodos o, en la partida de **misiones secretas**, cumpliendo tu objetivo. La partida se guarda sola en el navegador.

## Qué se aprende

- **Cómo está unido Internet:** cada nodo tiene una ficha con su papel, sus enlaces y un consejo de defensa.
- **Conceptos de ciberseguridad:** 40 preguntas opcionales con explicación, un glosario de 22 términos y sucesos como un cable averiado o un fallo de día cero.

Los retos y los sucesos se pueden desactivar.

## Límites

- El mapa es una simplificación: elige unos pocos nodos y enlaces, y Europa está ampliada para que se lea. No sirve como mapa de infraestructura.
- Se juega en un solo dispositivo; no hay partidas en red.
- La partida guardada vive en ese navegador. Si se borran sus datos, se pierde.
- Los ataques son ficción de juego de mesa: la aplicación no se conecta a ningún sistema.

## Desarrollo

Hace falta [Bun](https://bun.sh/).

```bash
bun install
bun run dev      # http://localhost:3000
bun run lint     # tipos
bun run test     # reglas, CPU, mapa y preguntas
bun run build
```

React, TypeScript, Vite y Tailwind. Sin servidor: todo ocurre en el navegador.

## Licencia

[MIT](LICENSE). Contorno de los continentes: [world-atlas](https://github.com/topojson/world-atlas), a partir de Natural Earth.

Proyecto educativo independiente de [Un Fantasma en el Sistema](https://www.unfantasmaenelsistema.com/), sin relación con los fabricantes de otros juegos de mesa.
