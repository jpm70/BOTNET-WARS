import React, { useLayoutEffect, useMemo, useRef, useState } from 'react';
import { Maximize2, Minus, Plus } from 'lucide-react';
import { getLandPath } from '../game/land';
import { LINKS, linkId, MAP_HEIGHT, MAP_WIDTH, REGION_LIST, REGIONS, TERRITORIES, TERRITORY_LIST } from '../game/mapData';
import { getAttackableTargets, getFortifyReachable, mustTradeCards } from '../game/rules';
import type { GameState, LinkDef, RegionId, TerritoryId } from '../game/types';
import { FactionShape } from './FactionShape';

interface WorldMapProps {
  game: GameState | null;
  interactive: boolean;
  highlightedRegion: RegionId | null;
  pulseId: TerritoryId | null;
  line: { from: TerritoryId; to: TerritoryId } | null;
  onNodeClick: (id: TerritoryId, five: boolean) => void;
  onNodeRemove: (id: TerritoryId) => void;
  onNodeInfo: (id: TerritoryId) => void;
}

const LAND = getLandPath();
const R = 16;

/** Curvatura de algunos enlaces para que no pasen por encima de otros nodos */
const BEND: Record<string, number> = {
  [linkId('losangeles', 'valparaiso')]: 0.22,
  [linkId('miami', 'fortaleza')]: -0.12,
  [linkId('fortaleza', 'lisboa')]: 0.1,
  [linkId('ashburn', 'dublin')]: -0.12,
  [linkId('ashburn', 'bilbao')]: -0.06,
  [linkId('lisboa', 'dakar')]: 0.15,
  [linkId('dakar', 'luanda')]: 0.16,
  [linkId('luanda', 'ciudaddelcabo')]: 0.15,
  [linkId('ciudaddelcabo', 'mombasa')]: 0.25,
  [linkId('mombasa', 'bombay')]: 0.18,
  [linkId('marsella', 'alejandria')]: 0.12,
  [linkId('bombay', 'singapur')]: 0.15,
  [linkId('hongkong', 'tokio')]: 0.12,
  [linkId('guam', 'sidney')]: -0.1,
  [linkId('seattle', 'ashburn')]: -0.08,
};

function linkPaths(l: LinkDef): string[] {
  const a = TERRITORIES[l.from];
  const b = TERRITORIES[l.to];
  if (l.wraps) return [`M${a.x},${a.y} Q${a.x / 2},${a.y - 14} 0,${a.y + 6}`, `M${b.x},${b.y} Q${(b.x + MAP_WIDTH) / 2},${b.y - 14} ${MAP_WIDTH},${b.y + 6}`];
  const k = BEND[l.id] ?? 0;
  const cx = (a.x + b.x) / 2 - (b.y - a.y) * k;
  const cy = (a.y + b.y) / 2 + (b.x - a.x) * k;
  return [`M${a.x},${a.y} Q${cx.toFixed(1)},${cy.toFixed(1)} ${b.x},${b.y}`];
}

const LINK_SHAPES = LINKS.map((l) => ({ ...l, paths: linkPaths(l), mid: { x: (TERRITORIES[l.from].x + TERRITORIES[l.to].x) / 2, y: (TERRITORIES[l.from].y + TERRITORIES[l.to].y) / 2 } }));

const LABEL = {
  b: { x: 0, y: R + 15, anchor: 'middle' },
  t: { x: 0, y: -R - 8, anchor: 'middle' },
  l: { x: -R - 8, y: 4.5, anchor: 'end' },
  r: { x: R + 8, y: 4.5, anchor: 'start' },
} as const;

const OUTLINE: React.CSSProperties = { paintOrder: 'stroke fill', stroke: '#060c16', strokeWidth: 4, strokeLinejoin: 'round' };

export const WorldMap: React.FC<WorldMapProps> = ({ game, interactive, highlightedRegion, pulseId, line, onNodeClick, onNodeRemove, onNodeInfo }) => {
  const boxRef = useRef<HTMLDivElement>(null);
  const [box, setBox] = useState({ w: 0, h: 0 });
  const [zoom, setZoom] = useState(1);
  const drag = useRef<{ x: number; y: number; left: number; top: number; moved: boolean } | null>(null);
  const center = useRef({ x: 0.53, y: 0.42 });

  useLayoutEffect(() => {
    const el = boxRef.current!;
    const measure = () => setBox({ w: el.clientWidth, h: el.clientHeight });
    measure();
    const obs = new ResizeObserver(measure);
    obs.observe(el);
    return () => obs.disconnect();
  }, []);

  // A tamaño normal cabe entero; en pantallas pequeñas no baja de un tamaño que se pueda tocar
  const fit = Math.min(box.w, (box.h * MAP_WIDTH) / MAP_HEIGHT);
  const base = Math.max(fit, box.w >= 700 ? 0 : interactive ? 1000 : 700);
  const minZoom = base ? fit / base : 1;
  const width = Math.round(base * Math.max(minZoom, zoom));
  const height = Math.round((width * MAP_HEIGHT) / MAP_WIDTH);

  useLayoutEffect(() => {
    const el = boxRef.current!;
    el.scrollLeft = center.current.x * width - box.w / 2;
    el.scrollTop = center.current.y * height - box.h / 2;
  }, [width, height, box.w, box.h]);

  const rememberCenter = () => {
    const el = boxRef.current!;
    if (width > box.w) center.current.x = (el.scrollLeft + box.w / 2) / width;
    if (height > box.h) center.current.y = (el.scrollTop + box.h / 2) / height;
  };

  const player = game?.players[game.currentPlayerIndex];
  const myTurn = Boolean(interactive && game && player && !player.isAI && game.screen === 'playing' && !game.combat);
  const owners = useMemo(() => new Map(game?.players.map((p) => [p.id, p])), [game?.players]);

  const targets = useMemo(() => {
    if (!game || !player || !myTurn || !game.selectedFrom) return new Set<TerritoryId>();
    if (game.phase === 'attack' && game.reinforcementsLeft === 0) return new Set(getAttackableTargets(game.territories, player.id, game.selectedFrom, game.cutLink));
    if (game.phase === 'fortify' && !game.fortifyUsed) return new Set(getFortifyReachable(game.territories, player.id, game.selectedFrom, game.cutLink));
    return new Set<TerritoryId>();
  }, [game, player, myTurn]);

  const isUsable = (id: TerritoryId): boolean => {
    if (!game || !player || !myTurn || mustTradeCards(game)) return false;
    const t = game.territories[id];
    const mine = t.ownerId === player.id;
    if (game.phase === 'setup_deploy' || game.reinforcementsLeft > 0) return mine;
    if (game.phase === 'attack') return targets.has(id) || (mine && t.bots >= 2 && getAttackableTargets(game.territories, player.id, id, game.cutLink).length > 0);
    if (game.phase === 'fortify' && !game.fortifyUsed) return targets.has(id) || (mine && t.bots >= 2);
    return false;
  };

  const accent = game?.phase === 'attack' ? '#fbbf24' : '#22d3ee';

  return (
    <div className="relative w-full h-full bg-[#060c16] select-none">
      <div
        ref={boxRef}
        className={`w-full h-full flex ${interactive ? 'overflow-auto map-scroll' : 'overflow-hidden'}`}
        onScroll={rememberCenter}
        onPointerDown={(e) => {
          if (e.pointerType === 'mouse' && e.button === 0) {
            const el = boxRef.current!;
            drag.current = { x: e.clientX, y: e.clientY, left: el.scrollLeft, top: el.scrollTop, moved: false };
          }
        }}
        onPointerMove={(e) => {
          const d = drag.current;
          if (!d || !(e.buttons & 1)) return;
          if (Math.hypot(e.clientX - d.x, e.clientY - d.y) > 5) d.moved = true;
          if (d.moved) boxRef.current!.scrollTo(d.left - (e.clientX - d.x), d.top - (e.clientY - d.y));
        }}
      >
        <svg
          viewBox={`0 0 ${MAP_WIDTH} ${MAP_HEIGHT}`}
          width={width || undefined}
          height={height || undefined}
          className="m-auto shrink-0 block"
          role="group"
          aria-label={`Mapa de la red con ${TERRITORY_LIST.length} nodos`}
        >
          <defs>
            <pattern id="grid" width="40" height="40" patternUnits="userSpaceOnUse">
              <path d="M40 0H0V40" fill="none" stroke="rgba(56,189,248,.06)" />
            </pattern>
          </defs>
          <rect width={MAP_WIDTH} height={MAP_HEIGHT} fill="#081424" />
          <rect width={MAP_WIDTH} height={MAP_HEIGHT} fill="url(#grid)" />
          <path d={LAND} fill="#13263f" stroke="#24476e" strokeWidth="1" strokeLinejoin="round" />

          {/* Mancha de cada región: sus nodos y los enlaces que los unen */}
          {REGION_LIST.map((r) => (
            <g key={r.id} opacity={highlightedRegion === r.id ? 0.38 : 0.15} fill={r.color} stroke={r.color} strokeLinecap="round" aria-hidden="true">
              {r.territories.map((t) => (
                <circle key={t} cx={TERRITORIES[t].x} cy={TERRITORIES[t].y} r="34" stroke="none" />
              ))}
              {LINK_SHAPES.filter((l) => TERRITORIES[l.from].region === r.id && TERRITORIES[l.to].region === r.id).map((l) => (
                <path key={l.id} d={l.paths[0]} fill="none" strokeWidth="34" />
              ))}
            </g>
          ))}

          <g fill="none" strokeLinecap="round">
            {LINK_SHAPES.map((l) => {
              const cut = game?.cutLink === l.id;
              const active = Boolean(game?.selectedFrom && ((game.selectedFrom === l.from && targets.has(l.to)) || (game.selectedFrom === l.to && targets.has(l.from))));
              return l.paths.map((d, i) => (
                <path
                  key={l.id + i}
                  d={d}
                  stroke={cut ? '#f87171' : active ? accent : l.cable ? '#38bdf8' : '#94a3b8'}
                  strokeOpacity={cut ? 0.9 : active ? 1 : 0.55}
                  strokeWidth={active ? 3.4 : 2}
                  strokeDasharray={cut ? '2 9' : l.cable ? '7 5' : undefined}
                />
              ));
            })}
          </g>
          <g fontSize="11" fill="#7dd3fc" style={OUTLINE} aria-hidden="true">
            <text x="4" y="222">Tokio</text>
            <text x="4" y="326">Sídney</text>
            <text x={MAP_WIDTH - 4} y="330" textAnchor="end">Seattle</text>
            <text x={MAP_WIDTH - 4} y="560" textAnchor="end">L. Ángeles</text>
          </g>
          {LINK_SHAPES.filter((l) => l.id === game?.cutLink).map((l) => {
            const at = l.wraps ? { x: 30, y: TERRITORIES[l.from].y } : l.mid;
            return (
              <g key={l.id} transform={`translate(${at.x},${at.y})`} aria-hidden="true">
                <circle r="10" fill="#450a0a" stroke="#f87171" strokeWidth="1.5" />
                <path d="M-4,-4L4,4M4,-4L-4,4" stroke="#fecaca" strokeWidth="2.4" strokeLinecap="round" />
              </g>
            );
          })}

          <g fontSize="13" fontWeight="700" textAnchor="middle" className="font-display uppercase" style={{ ...OUTLINE, letterSpacing: '.06em' }}>
            {REGION_LIST.map((r) => {
              const first = game?.territories[r.territories[0]].ownerId;
              const owner = first && r.territories.every((t) => game!.territories[t].ownerId === first) ? owners.get(first) : null;
              return (
                <text key={r.id} x={r.labelX} y={r.labelY} fill={owner ? owner.lightColor : r.color} opacity={highlightedRegion && highlightedRegion !== r.id ? 0.3 : 1}>
                  {r.name} +{r.bonus}
                </text>
              );
            })}
          </g>

          {line && !LINKS.some((l) => l.wraps && l.id === linkId(line.from, line.to)) && (
            <line x1={TERRITORIES[line.from].x} y1={TERRITORIES[line.from].y} x2={TERRITORIES[line.to].x} y2={TERRITORIES[line.to].y} stroke="#f8fafc" strokeWidth="4" strokeDasharray="8 6" className="animate-cable-flow" />
          )}

          {TERRITORY_LIST.map((t) => {
            const st = game?.territories[t.id];
            const owner = st ? owners.get(st.ownerId) : null;
            const region = REGIONS[t.region];
            const usable = isUsable(t.id);
            const selected = game?.selectedFrom === t.id;
            const target = targets.has(t.id);
            const dim = (highlightedRegion && highlightedRegion !== t.region) || (myTurn && game?.selectedFrom && !target && !selected);
            const label = LABEL[t.side];
            return (
              <g
                key={t.id}
                transform={`translate(${t.x},${t.y})`}
                data-node={t.id}
                data-usable={usable || undefined}
                role={interactive ? 'button' : undefined}
                aria-disabled={interactive ? !usable : undefined}
                aria-pressed={selected || undefined}
                aria-label={interactive && st && owner ? `${t.name}, ${region.name}, de ${owner.name}, ${st.bots} ${st.bots === 1 ? 'bot' : 'bots'}` : undefined}
                tabIndex={usable ? 0 : undefined}
                className={`node ${usable ? 'cursor-pointer' : ''}`}
                opacity={dim ? 0.45 : 1}
                onPointerEnter={(e) => interactive && e.pointerType === 'mouse' && onNodeInfo(t.id)}
                onFocus={() => interactive && onNodeInfo(t.id)}
                onClick={(e) => {
                  if (!interactive) return;
                  if (drag.current?.moved) return;
                  onNodeInfo(t.id);
                  onNodeClick(t.id, e.shiftKey);
                }}
                onContextMenu={(e) => {
                  if (!interactive) return;
                  e.preventDefault();
                  onNodeRemove(t.id);
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    onNodeClick(t.id, e.shiftKey);
                  } else if (e.key === '-' || e.key === 'Delete') onNodeRemove(t.id);
                }}
              >
                <circle r="25" fill="transparent" />
                {(selected || target) && <circle className="ring" r="24" fill="none" stroke={selected ? '#fff' : accent} strokeWidth="2.5" strokeDasharray={target ? '5 3' : undefined} />}
                <g className={pulseId === t.id ? 'animate-badge-pop' : undefined}>
                  <FactionShape colorId={owner?.colorId} r={R} fill={owner ? owner.color : '#0f1d33'} stroke={owner ? owner.lightColor : region.color} strokeWidth="2.2" />
                  {st && (
                    <text y="5.2" textAnchor="middle" fontSize={st.bots > 99 ? 12 : 15} fontWeight="700" fill="#fff" className="font-mono">
                      {st.bots}
                    </text>
                  )}
                </g>
                <text x={label.x} y={label.y} textAnchor={label.anchor} fontSize="12.5" fontWeight="600" fill={region.color} style={OUTLINE}>
                  {t.name}
                </text>
              </g>
            );
          })}
        </svg>
      </div>

      {interactive && (
        <div className="absolute bottom-2 left-2 flex items-center gap-0.5 bg-[#0a1322]/95 border border-slate-700 rounded-lg p-0.5">
          {(
            [
              ['Acercar mapa', Plus, () => setZoom((z) => Math.min(3, Math.max(minZoom, z) * 1.3)), zoom >= 3],
              ['Alejar mapa', Minus, () => setZoom((z) => Math.max(minZoom, z / 1.3)), zoom <= minZoom],
              ['Ver el mapa a tamaño normal', Maximize2, () => setZoom(1), zoom === 1],
            ] as const
          ).map(([label, Icon, action, disabled]) => (
            <button key={label} type="button" onClick={action} disabled={disabled} aria-label={label} title={label} className="w-9 h-9 inline-flex items-center justify-center rounded text-slate-200 hover:bg-slate-800 disabled:opacity-35">
              <Icon className="w-4 h-4" />
            </button>
          ))}
        </div>
      )}
    </div>
  );
};
