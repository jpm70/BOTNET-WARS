import React, { useMemo, useRef, useState } from 'react';
import { Crosshair, Info, Maximize2, Minus, Plus } from 'lucide-react';
import { CONTINENTS, CONTINENT_LIST, TERRITORIES, TERRITORY_LIST } from '../game/mapData';
import { NODE_INTEL } from '../game/education';
import { getRealGeoMapData } from '../game/realGeoMap';
import { getAttackableTargets, getFortifyReachable } from '../game/rules';
import { ContinentId, GameState, TerritoryId } from '../game/types';

interface WorldMapProps {
  game: GameState | null;
  interactive?: boolean;
  highlightedContinent?: ContinentId | null;
  pulseTerritoryId?: TerritoryId | null;
  onTerritoryClick?: (id: TerritoryId, shiftKey?: boolean) => void;
  onTerritoryRightClick?: (id: TerritoryId) => void;
  activeLineFrom?: TerritoryId | null;
  activeLineTo?: TerritoryId | null;
}

const FACTION_PATTERN_ID: Record<string, string> = {
  red: 'pat-red',
  blue: 'pat-blue',
  green: 'pat-green',
  amber: 'pat-amber',
  purple: 'pat-purple',
  cyan: 'pat-cyan',
};

export const WorldMap: React.FC<WorldMapProps> = ({
  game,
  interactive = true,
  highlightedContinent = null,
  pulseTerritoryId = null,
  onTerritoryClick,
  onTerritoryRightClick,
  activeLineFrom = null,
  activeLineTo = null,
}) => {
  const geo = useMemo(() => getRealGeoMapData(), []);
  const containerRef = useRef<HTMLDivElement>(null);
  const [hoveredId, setHoveredId] = useState<TerritoryId | null>(null);
  const [zoom, setZoom] = useState<number>(1);
  const [pan, setPan] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const dragRef = useRef<{
    active: boolean;
    startX: number;
    startY: number;
    origX: number;
    origY: number;
    moved: boolean;
  }>({ active: false, startX: 0, startY: 0, origX: 0, origY: 0, moved: false });

  const playerMap = useMemo(() => {
    const map = new Map<string, GameState['players'][number]>();
    if (game) {
      for (const p of game.players) map.set(p.id, p);
    }
    return map;
  }, [game]);

  const currentPlayer = game ? game.players[game.currentPlayerIndex] : null;
  const isHumanTurn = Boolean(
    interactive &&
      game &&
      currentPlayer &&
      !currentPlayer.isAI &&
      game.screen === 'playing' &&
      !game.combat
  );
  const colorblind = Boolean(game?.colorblindMode);

  const { validTargets, validFortify } = useMemo(() => {
    if (!game || !currentPlayer || !isHumanTurn || !game.selectedFrom) {
      return { validTargets: new Set<TerritoryId>(), validFortify: new Set<TerritoryId>() };
    }
    if (game.phase === 'attack') {
      return {
        validTargets: new Set(
          getAttackableTargets(game.territories, currentPlayer.id, game.selectedFrom)
        ),
        validFortify: new Set<TerritoryId>(),
      };
    }
    if (game.phase === 'fortify' && !game.fortifyUsed) {
      return {
        validTargets: new Set<TerritoryId>(),
        validFortify: new Set(
          getFortifyReachable(game.territories, currentPlayer.id, game.selectedFrom)
        ),
      };
    }
    return { validTargets: new Set<TerritoryId>(), validFortify: new Set<TerritoryId>() };
  }, [game, currentPlayer, isHumanTurn]);

  const clampPan = (x: number, y: number, z: number) => {
    const maxX = (geo.width * (z - 1)) / 2 + 160;
    const maxY = (geo.height * (z - 1)) / 2 + 100;
    return {
      x: Math.max(-maxX, Math.min(maxX, x)),
      y: Math.max(-maxY, Math.min(maxY, y)),
    };
  };

  const handleWheel = (e: React.WheelEvent<HTMLDivElement>) => {
    if (!interactive) return;
    e.preventDefault();
    const factor = e.deltaY < 0 ? 1.16 : 0.86;
    const nextZoom = Math.max(0.85, Math.min(3.2, Number((zoom * factor).toFixed(2))));
    setZoom(nextZoom);
    setPan((prev) => clampPan(prev.x, prev.y, nextZoom));
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!interactive || e.button !== 0) return;
    dragRef.current = {
      active: true,
      startX: e.clientX,
      startY: e.clientY,
      origX: pan.x,
      origY: pan.y,
      moved: false,
    };
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragRef.current.active) return;
    const dx = e.clientX - dragRef.current.startX;
    const dy = e.clientY - dragRef.current.startY;
    if (Math.abs(dx) > 5 || Math.abs(dy) > 5) {
      dragRef.current.moved = true;
    }
    if (dragRef.current.moved) {
      setPan(clampPan(dragRef.current.origX + dx, dragRef.current.origY + dy, zoom));
    }
  };

  const handlePointerUp = () => {
    dragRef.current.active = false;
  };

  const handleTerritorySelect = (id: TerritoryId, e: React.MouseEvent) => {
    if (!interactive || !onTerritoryClick) return;
    if (dragRef.current.moved) {
      dragRef.current.moved = false;
      return;
    }
    onTerritoryClick(id, e.shiftKey);
  };

  const adjustZoom = (delta: number) => {
    const nextZoom = Math.max(0.85, Math.min(3.2, Number((zoom + delta).toFixed(2))));
    setZoom(nextZoom);
    setPan((prev) => clampPan(prev.x, prev.y, nextZoom));
  };

  const resetView = () => {
    setZoom(1);
    setPan({ x: 0, y: 0 });
  };

  const hoveredDef = hoveredId ? TERRITORIES[hoveredId] : null;
  const hoveredState = hoveredId && game ? game.territories[hoveredId] : null;
  const hoveredOwner = hoveredState ? playerMap.get(hoveredState.ownerId) : null;
  const hoveredIntel = hoveredId ? NODE_INTEL[hoveredId] : null;

  const hoverHint = useMemo(() => {
    if (!hoveredId || !game || !currentPlayer || !isHumanTurn) return '';
    const t = game.territories[hoveredId];
    if (game.phase === 'setup_deploy' || game.phase === 'reinforce') {
      return t.ownerId === currentPlayer.id
        ? 'Clic +1 · Shift+Clic +5 · Clic der. -1'
        : 'Nodo enemigo';
    }
    if (game.phase === 'attack') {
      if (validTargets.has(hoveredId)) return 'Clic para atacar este nodo';
      if (t.ownerId === currentPlayer.id && t.bots >= 2) return 'Origen válido (clic para seleccionar)';
      if (t.ownerId === currentPlayer.id) return 'Necesita ≥ 2 bots para atacar';
      return 'Selecciona un nodo propio adyacente';
    }
    if (game.phase === 'fortify') {
      if (game.fortifyUsed) return 'Fortificación usada este turno';
      if (validFortify.has(hoveredId)) return 'Clic para mover bots aquí (red BFS)';
      if (t.ownerId === currentPlayer.id && t.bots >= 2) return 'Origen válido de fortificación';
      return '';
    }
    return '';
  }, [hoveredId, game, currentPlayer, isHumanTurn, validTargets, validFortify]);

  const previewLine = useMemo(() => {
    const fromId =
      activeLineFrom ??
      (game?.selectedFrom &&
      hoveredId &&
      (validTargets.has(hoveredId) || validFortify.has(hoveredId))
        ? game.selectedFrom
        : null);
    const toId =
      activeLineTo ??
      (game?.selectedFrom &&
      hoveredId &&
      (validTargets.has(hoveredId) || validFortify.has(hoveredId))
        ? hoveredId
        : null);
    if (!fromId || !toId || fromId === toId) return null;
    if (
      (fromId === 'alaska' && toId === 'kamchatka') ||
      (fromId === 'kamchatka' && toId === 'alaska')
    ) {
      return null;
    }
    return {
      from: geo.territories[fromId],
      to: geo.territories[toId],
      isFortify: game?.phase === 'fortify' && !activeLineFrom,
    };
  }, [activeLineFrom, activeLineTo, game?.selectedFrom, game?.phase, hoveredId, validTargets, validFortify, geo]);

  return (
    <div
      ref={containerRef}
      className="relative w-full h-full overflow-hidden bg-[#060c16] select-none touch-none"
      onWheel={handleWheel}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerLeave={handlePointerUp}
      data-testid="world-map-container"
    >
      {/* Subtle War Room bathymetric ambient gradient */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          background:
            'radial-gradient(ellipse 90% 80% at 50% 48%, rgba(14, 34, 64, 0.72) 0%, rgba(7, 13, 23, 0.96) 72%, #040810 100%)',
        }}
      />

      <div
        className="w-full h-full flex items-center justify-center"
        style={{
          transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})`,
          transformOrigin: 'center center',
          transition: dragRef.current.active ? 'none' : 'transform 140ms cubic-bezier(0.16,1,0.3,1)',
        }}
      >
        <svg
          viewBox={`0 0 ${geo.width} ${geo.height}`}
          className="w-full h-full max-w-full max-h-full"
          role="img"
          aria-label="Mapa mundial geográfico real de BOTNET WARS con 42 territorios"
        >
          <defs>
            {/* Ocean cartographic grid */}
            <pattern id="soc-grid" width="36" height="36" patternUnits="userSpaceOnUse">
              <path
                d="M 36 0 L 0 0 0 36"
                fill="none"
                stroke="rgba(56, 189, 248, 0.05)"
                strokeWidth="0.7"
              />
            </pattern>
            <pattern id="soc-grid-major" width="144" height="144" patternUnits="userSpaceOnUse">
              <path
                d="M 144 0 L 0 0 0 144"
                fill="none"
                stroke="rgba(56, 189, 248, 0.09)"
                strokeWidth="0.9"
              />
            </pattern>

            {/* Colorblind accessibility faction textures */}
            <pattern id="pat-red" width="8" height="8" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
              <line x1="0" y1="0" x2="0" y2="8" stroke="rgba(255,255,255,0.32)" strokeWidth="1.6" />
            </pattern>
            <pattern id="pat-blue" width="8" height="8" patternUnits="userSpaceOnUse">
              <circle cx="4" cy="4" r="1.4" fill="rgba(255,255,255,0.34)" />
            </pattern>
            <pattern id="pat-green" width="8" height="8" patternUnits="userSpaceOnUse" patternTransform="rotate(-45)">
              <line x1="0" y1="0" x2="0" y2="8" stroke="rgba(255,255,255,0.32)" strokeWidth="1.6" />
            </pattern>
            <pattern id="pat-amber" width="10" height="10" patternUnits="userSpaceOnUse">
              <line x1="0" y1="5" x2="10" y2="5" stroke="rgba(255,255,255,0.32)" strokeWidth="1.4" />
            </pattern>
            <pattern id="pat-purple" width="9" height="9" patternUnits="userSpaceOnUse">
              <path d="M 0 0 L 9 9 M 9 0 L 0 9" stroke="rgba(255,255,255,0.28)" strokeWidth="1.2" />
            </pattern>
            <pattern id="pat-cyan" width="8" height="8" patternUnits="userSpaceOnUse">
              <line x1="4" y1="0" x2="4" y2="8" stroke="rgba(255,255,255,0.32)" strokeWidth="1.4" />
            </pattern>

            <marker
              id="arrow-atk"
              viewBox="0 0 10 10"
              refX="8"
              refY="5"
              markerWidth="6"
              markerHeight="6"
              orient="auto-start-reverse"
            >
              <path d="M 0 0 L 10 5 L 0 10 z" fill="#f87171" />
            </marker>
            <marker
              id="arrow-fort"
              viewBox="0 0 10 10"
              refX="8"
              refY="5"
              markerWidth="6"
              markerHeight="6"
              orient="auto-start-reverse"
            >
              <path d="M 0 0 L 10 5 L 0 10 z" fill="#38bdf8" />
            </marker>
          </defs>

          {/* Ocean Surface & Subtle Bathymetry Sphere */}
          <rect width={geo.width} height={geo.height} fill="#060c16" />
          <path d={geo.graticuleOutlineD} fill="#091527" stroke="rgba(56,189,248,0.16)" strokeWidth="1" />
          <rect width={geo.width} height={geo.height} fill="url(#soc-grid)" />
          <rect width={geo.width} height={geo.height} fill="url(#soc-grid-major)" />

          {/* Coastal Shelf Bathymetry Halo (behind real coastlines) */}
          <g pointerEvents="none" opacity="0.55">
            {geo.allLandPaths.map((d, idx) => (
              <path
                key={`shelf-${idx}`}
                d={d}
                fill="#0b1f38"
                stroke="rgba(56, 189, 248, 0.22)"
                strokeWidth="7"
                strokeLinejoin="round"
                strokeLinecap="round"
              />
            ))}
          </g>

          {/* Submarine Fiber Optic Cables (two-pass crisp glow without heavy blur filter) */}
          <g pointerEvents="none">
            {geo.seaCablePaths.map((cable) => {
              const isActive =
                (game?.selectedFrom === cable.from &&
                  (validTargets.has(cable.to) || validFortify.has(cable.to))) ||
                (game?.selectedFrom === cable.to &&
                  (validTargets.has(cable.from) || validFortify.has(cable.from)));
              return cable.paths.map((d, idx) => (
                <React.Fragment key={`${cable.id}-${idx}`}>
                  <path
                    d={d}
                    fill="none"
                    stroke={isActive ? '#fde047' : '#38bdf8'}
                    strokeWidth={isActive ? 5.2 : 3.2}
                    strokeOpacity={isActive ? 0.28 : 0.16}
                    strokeLinecap="round"
                  />
                  <path
                    d={d}
                    fill="none"
                    stroke={isActive ? '#fde047' : '#38bdf8'}
                    strokeWidth={isActive ? 2.4 : 1.4}
                    strokeOpacity={isActive ? 0.96 : 0.72}
                    strokeDasharray="5 5"
                    className={isActive ? 'animate-cable-flow' : undefined}
                  />
                </React.Fragment>
              ));
            })}
          </g>

          {/* Wrap-around indicators for Alaska <-> Kamchatka */}
          <g pointerEvents="none" className="font-mono text-[9px]" fill="#7dd3fc" opacity="0.88">
            <text x="14" y="106">← KM</text>
            <text x={geo.width - 42} y="106">AK →</text>
          </g>

          {/* Interactive Real-Geography Territories (all 42) */}
          <g>
            {TERRITORY_LIST.map((t) => {
              const shape = geo.territories[t.id];
              const tState = game?.territories[t.id];
              const owner = tState ? playerMap.get(tState.ownerId) : null;
              const cont = CONTINENTS[t.continent];

              const isSelected = game?.selectedFrom === t.id;
              const isTarget = validTargets.has(t.id);
              const isFortifyTarget = validFortify.has(t.id);
              const isHovered = hoveredId === t.id;
              const isContHighlight = highlightedContinent === t.continent;
              const isOwnedByCurrent = Boolean(currentPlayer && tState?.ownerId === currentPlayer.id);
              const isAttackSourceReady =
                isHumanTurn &&
                game?.phase === 'attack' &&
                isOwnedByCurrent &&
                (tState?.bots ?? 0) >= 2;
              const isFortifySourceReady =
                isHumanTurn &&
                game?.phase === 'fortify' &&
                !game.fortifyUsed &&
                isOwnedByCurrent &&
                (tState?.bots ?? 0) >= 2;

              const baseFill = owner ? owner.color : cont.color;
              let fillOpacity = owner ? 0.72 : 0.45;
              if (isSelected) fillOpacity = 0.95;
              else if (isHovered) fillOpacity = 0.9;
              else if (isTarget || isFortifyTarget) fillOpacity = 0.88;
              else if (highlightedContinent && !isContHighlight) fillOpacity = 0.2;
              else if (
                game?.selectedFrom &&
                isHumanTurn &&
                !isTarget &&
                !isFortifyTarget &&
                !isSelected
              ) {
                fillOpacity = 0.36;
              }

              let strokeColor = isContHighlight ? '#ffffff' : owner ? '#0b1322' : cont.stroke;
              let strokeWidth = owner ? 0.9 : 0.75;
              if (isSelected) {
                strokeColor = '#ffffff';
                strokeWidth = 2.4;
              } else if (isTarget) {
                strokeColor = '#fbbf24';
                strokeWidth = 2.2;
              } else if (isFortifyTarget) {
                strokeColor = '#22d3ee';
                strokeWidth = 2;
              } else if (isHovered) {
                strokeColor = '#f8fafc';
                strokeWidth = 1.8;
              }

              const clickable =
                interactive &&
                isHumanTurn &&
                Boolean(
                  game?.phase === 'setup_deploy' || game?.phase === 'reinforce'
                    ? isOwnedByCurrent
                    : game?.phase === 'attack'
                    ? isTarget || isAttackSourceReady || isSelected
                    : game?.phase === 'fortify'
                    ? isFortifyTarget || isFortifySourceReady || isSelected
                    : false
                );

              const patternUrl =
                colorblind && owner && FACTION_PATTERN_ID[owner.colorId]
                  ? `url(#${FACTION_PATTERN_ID[owner.colorId]})`
                  : null;

              return (
                <g
                  key={t.id}
                  role={interactive && game?.screen === 'playing' ? 'button' : undefined}
                  aria-label={
                    tState && owner
                      ? `${t.name}, ${cont.name}, controlado por ${owner.name}, ${tState.bots} ${
                          tState.bots === 1 ? 'bot' : 'bots'
                        }`
                      : t.name
                  }
                  tabIndex={clickable ? 0 : -1}
                  data-territory={t.id}
                  style={{ cursor: clickable ? 'pointer' : 'default' }}
                  className="focus:outline-none"
                  onMouseEnter={() => interactive && setHoveredId(t.id)}
                  onMouseLeave={() =>
                    interactive && setHoveredId((prev) => (prev === t.id ? null : prev))
                  }
                  onClick={(e) => handleTerritorySelect(t.id, e)}
                  onContextMenu={(e) => {
                    if (interactive && onTerritoryRightClick) {
                      e.preventDefault();
                      onTerritoryRightClick(t.id);
                    }
                  }}
                  onKeyDown={(e) => {
                    if (clickable && (e.key === 'Enter' || e.key === ' ')) {
                      e.preventDefault();
                      onTerritoryClick?.(t.id, e.shiftKey);
                    }
                  }}
                >
                  {shape.paths.map((d, idx) => (
                    <React.Fragment key={idx}>
                      <path
                        d={d}
                        fill={baseFill}
                        fillOpacity={fillOpacity}
                        stroke={strokeColor}
                        strokeWidth={strokeWidth}
                        strokeLinejoin="round"
                        className="transition-[fill-opacity,stroke] duration-150"
                      />
                      {patternUrl && (
                        <path d={d} fill={patternUrl} pointerEvents="none" opacity="0.8" />
                      )}
                    </React.Fragment>
                  ))}
                </g>
              );
            })}
          </g>

          {/* Subtle Continent Labels */}
          <g pointerEvents="none">
            {geo.continentLabels.map((lbl) => {
              const cont = CONTINENTS[lbl.id];
              const ownerId = game
                ? cont.territories.every(
                    (tid) =>
                      game.territories[tid].ownerId ===
                      game.territories[cont.territories[0]].ownerId
                  )
                  ? game.territories[cont.territories[0]].ownerId
                  : null
                : null;
              const owner = ownerId ? playerMap.get(ownerId) : null;
              return (
                <text
                  key={lbl.id}
                  x={lbl.x}
                  y={lbl.y}
                  textAnchor="middle"
                  className="font-display font-bold tracking-wider uppercase"
                  fontSize="11.5"
                  fill={owner ? owner.lightColor : cont.stroke}
                  opacity={highlightedContinent && highlightedContinent !== lbl.id ? 0.3 : 0.9}
                  style={{
                    paintOrder: 'stroke fill',
                    stroke: '#060c16',
                    strokeWidth: '3.5px',
                    strokeLinejoin: 'round',
                  }}
                >
                  {cont.name} (+{cont.bonus})
                </text>
              );
            })}
          </g>

          {/* Active Attack / Fortify Vector Line */}
          {previewLine && (
            <g pointerEvents="none">
              <line
                x1={previewLine.from.cx}
                y1={previewLine.from.cy}
                x2={previewLine.to.cx}
                y2={previewLine.to.cy}
                stroke={previewLine.isFortify ? '#38bdf8' : '#f87171'}
                strokeWidth="3"
                strokeDasharray="7 5"
                markerEnd={previewLine.isFortify ? 'url(#arrow-fort)' : 'url(#arrow-atk)'}
                className="animate-cable-flow"
              />
            </g>
          )}

          {/* Territory Troop Badges & Crisp Labels */}
          <g pointerEvents="none">
            {TERRITORY_LIST.map((t) => {
              const shape = geo.territories[t.id];
              const tState = game?.territories[t.id];
              const owner = tState ? playerMap.get(tState.ownerId) : null;
              const isSelected = game?.selectedFrom === t.id;
              const isTarget = validTargets.has(t.id);
              const isFortifyTarget = validFortify.has(t.id);
              const isPulsing = pulseTerritoryId === t.id;
              const cont = CONTINENTS[t.continent];

              const badgeColor = owner ? owner.darkColor : '#0f172a';
              const ringColor = isSelected
                ? '#ffffff'
                : isTarget
                ? '#fbbf24'
                : isFortifyTarget
                ? '#22d3ee'
                : owner
                ? owner.lightColor
                : cont.stroke;

              const radius = tState && tState.bots >= 100 ? 13 : 11;

              return (
                <g key={`node-${t.id}`} transform={`translate(${shape.cx.toFixed(1)}, ${shape.cy.toFixed(1)})`}>
                  {(isSelected || isTarget || isFortifyTarget) && (
                    <circle
                      r={radius + 4.5}
                      fill="none"
                      stroke={ringColor}
                      strokeWidth="1.6"
                      strokeDasharray={isTarget ? '4 2.5' : undefined}
                    />
                  )}
                  <g className={isPulsing ? 'animate-badge-pop' : ''}>
                    <circle cy={1.8} r={radius + 1.4} fill="rgba(2, 6, 14, 0.7)" />
                    <circle
                      r={radius}
                      fill={badgeColor}
                      stroke={ringColor}
                      strokeWidth={isSelected ? 2.6 : 1.7}
                    />
                    <text
                      textAnchor="middle"
                      dominantBaseline="central"
                      fill="#f8fafc"
                      className="font-mono font-bold tabular-nums"
                      fontSize={tState && tState.bots >= 100 ? '8.5' : '10'}
                    >
                      {tState ? tState.bots : '•'}
                    </text>
                  </g>
                  <text
                    y={radius + 8.5}
                    textAnchor="middle"
                    fill="#f1f5f9"
                    fontSize="7.4"
                    className="font-sans font-semibold"
                    style={{
                      paintOrder: 'stroke fill',
                      stroke: '#060c16',
                      strokeWidth: '2.8px',
                      strokeLinejoin: 'round',
                    }}
                    opacity={highlightedContinent && highlightedContinent !== t.continent ? 0.3 : 0.94}
                  >
                    {t.shortName}
                  </text>
                </g>
              );
            })}
          </g>
        </svg>
      </div>

      {/* Rich Node Intel Hover Card */}
      {interactive && hoveredDef && hoveredState && hoveredOwner && hoveredIntel && (
        <div
          className="hidden sm:block absolute top-3 left-3 pointer-events-none bg-[#0a1322]/96 border border-slate-700/80 rounded-lg px-3.5 py-2.5 shadow-xl max-w-[285px]"
          data-testid="map-tooltip"
        >
          <div className="flex items-center justify-between gap-3">
            <span className="font-display text-base font-bold text-slate-100 leading-tight">
              {hoveredDef.name}
            </span>
            <span className="font-mono text-xs font-bold tabular-nums px-1.5 py-0.5 rounded bg-slate-800/90 text-slate-100">
              {hoveredState.bots}
            </span>
          </div>
          <div className="flex items-center gap-1.5 text-xs text-slate-400 mt-0.5">
            <span>{CONTINENTS[hoveredDef.continent].name}</span>
            <span aria-hidden="true">·</span>
            <span style={{ color: hoveredOwner.lightColor }} className="font-medium">
              {hoveredOwner.name}
            </span>
          </div>
          <div className="mt-1.5 pt-1.5 border-t border-slate-800/90 space-y-0.5">
            <div className="flex items-center gap-1.5 text-[11px] font-medium text-sky-300">
              <Info className="w-3 h-3 shrink-0" />
              <span className="truncate">{hoveredIntel.keyHub}</span>
            </div>
            <p className="text-[11px] text-slate-300 leading-snug">{hoveredIntel.fact}</p>
            <p className="text-[10.5px] text-emerald-300/90 leading-snug">
              Defensa: {hoveredIntel.defenseTip}
            </p>
          </div>
          {hoverHint && (
            <div className="text-[10.5px] text-amber-300 mt-1.5 border-t border-slate-800 pt-1">
              {hoverHint}
            </div>
          )}
        </div>
      )}

      {/* Map Attack Source Banner */}
      {interactive && isHumanTurn && game?.phase === 'attack' && game.selectedFrom && (
        <div className="absolute top-3 right-3 pointer-events-none bg-[#0a1322]/95 border border-amber-500/40 rounded-lg px-3 py-1.5 text-xs text-amber-200 flex items-center gap-2">
          <Crosshair className="w-3.5 h-3.5" />
          <span>
            Origen: <strong className="text-white">{TERRITORIES[game.selectedFrom].shortName}</strong> ({validTargets.size} objetivos)
          </span>
        </div>
      )}

      {/* Zoom & Pan Controls */}
      {interactive && (
        <div className="absolute bottom-3 left-3 flex items-center gap-1 bg-[#0a1322]/94 border border-slate-700/80 rounded-lg p-1 shadow-lg">
          <button
            type="button"
            onClick={() => adjustZoom(0.28)}
            aria-label="Acercar mapa"
            className="w-8 h-8 inline-flex items-center justify-center rounded text-slate-200 hover:bg-slate-800 transition-colors"
          >
            <Plus className="w-4 h-4" />
          </button>
          <span className="px-1.5 font-mono text-[11px] text-slate-400 tabular-nums w-11 text-center">
            {Math.round(zoom * 100)}%
          </span>
          <button
            type="button"
            onClick={() => adjustZoom(-0.28)}
            aria-label="Alejar mapa"
            className="w-8 h-8 inline-flex items-center justify-center rounded text-slate-200 hover:bg-slate-800 transition-colors"
          >
            <Minus className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={resetView}
            aria-label="Centrar mapa"
            title="Centrar mapa"
            className="w-8 h-8 inline-flex items-center justify-center rounded text-slate-200 hover:bg-slate-800 transition-colors border-l border-slate-800 ml-0.5 pl-0.5"
          >
            <Maximize2 className="w-3.5 h-3.5" />
          </button>
        </div>
      )}
    </div>
  );
};
