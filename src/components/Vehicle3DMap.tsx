import React, { createElement, useEffect, useRef, useState } from 'react';
import './Vehicle3DMap.css';

type SystemId = 'engine' | 'transmission' | 'chassis' | 'electrical';
type CameraOrbit = { theta: number; phi: number; radius: number };
type ModelViewerElement = HTMLElement & {
  cameraOrbit: string;
  getCameraOrbit?: () => CameraOrbit;
  jumpCameraToGoal?: () => void;
};
const MODEL_URL = 'https://cdn.mint.gg/owned-artifacts/24409916c6a5cd556bb79b7624f1913d7b048c54545cd9d3a74c08cecd8f72bc';
const VIEWER_SCRIPT = 'https://cdn.jsdelivr.net/npm/@google/model-viewer@4.4.0/dist/model-viewer.min.js';
const systems: { id: SystemId; label: string; detail: string; position: string }[] = [
  { id: 'engine', label: 'ENGINE & COOLING', detail: 'Engine block · turbo · cooling circuit', position: '0m 0.34m 0.68m' },
  { id: 'transmission', label: 'TRANSMISSION', detail: 'Gearbox · clutch · differential', position: '0m 0.18m 0.12m' },
  { id: 'chassis', label: 'CHASSIS & BRAKES', detail: 'Suspension · steering · braking', position: '0.42m 0.12m -0.55m' },
  { id: 'electrical', label: 'ELECTRICAL', detail: 'Battery · ECU · sensors · wiring', position: '-0.28m 0.34m 0.48m' },
];

export default function Vehicle3DMap({ brand = 'Vehicle', model = '3D Explorer', year = '', onSystemSelect }: { brand?: string; model?: string; year?: string; onSystemSelect?: (id: SystemId) => void }) {
  const viewerRef = useRef<ModelViewerElement | null>(null);
  const [viewerReady, setViewerReady] = useState(false);
  const [modelLoaded, setModelLoaded] = useState(false);
  const [modelError, setModelError] = useState(false);
  const [hovered, setHovered] = useState<SystemId | null>(null);
  const [selected, setSelected] = useState<SystemId | null>(null);

  useEffect(() => {
    if (customElements.get('model-viewer')) { setViewerReady(true); return; }
    let script = document.querySelector<HTMLScriptElement>('script[data-tuncar-model-viewer]');
    const onReady = () => setViewerReady(true);
    if (!script) {
      script = document.createElement('script');
      script.type = 'module';
      script.src = VIEWER_SCRIPT;
      script.dataset.tuncarModelViewer = 'true';
      document.head.appendChild(script);
    }
    script.addEventListener('load', onReady);
    const check = window.setInterval(() => {
      if (customElements.get('model-viewer')) { setViewerReady(true); window.clearInterval(check); }
    }, 150);
    return () => { script?.removeEventListener('load', onReady); window.clearInterval(check); };
  }, []);

  useEffect(() => {
    const viewer = viewerRef.current;
    if (!viewer) return;
    const onLoad = () => { setModelLoaded(true); setModelError(false); };
    const onError = () => setModelError(true);
    viewer.addEventListener('load', onLoad);
    viewer.addEventListener('error', onError);
    return () => { viewer.removeEventListener('load', onLoad); viewer.removeEventListener('error', onError); };
  }, [viewerReady]);

  const rotate = (direction: 'up' | 'down' | 'left' | 'right') => {
    const viewer = viewerRef.current;
    if (!viewer) return;
    const current = viewer.getCameraOrbit?.() || { theta: 0.62, phi: 1.25, radius: 2.8 };
    const step = 0.22;
    const theta = current.theta + (direction === 'left' ? -step : direction === 'right' ? step : 0);
    const phi = Math.max(0.22, Math.min(Math.PI - 0.22, current.phi + (direction === 'up' ? -step : direction === 'down' ? step : 0)));
    viewer.cameraOrbit = `${theta}rad ${phi}rad ${current.radius}m`;
    viewer.jumpCameraToGoal?.();
  };

  const chooseSystem = (id: SystemId) => {
    setSelected(id);
    onSystemSelect?.(id);
  };
  const active = systems.find(s => s.id === selected);
  const viewer = viewerReady ? createElement('model-viewer', {
    ref: viewerRef,
    src: MODEL_URL,
    alt: 'Realistic generic five-door hatchback 3D model',
    'camera-controls': true,
    'camera-orbit': '35deg 72deg 2.8m',
    'min-camera-orbit': 'auto 12deg 1.8m',
    'max-camera-orbit': 'auto 168deg 5m',
    'interaction-prompt': 'none',
    'shadow-intensity': '1',
    'exposure': '1',
    'environment-image': 'neutral',
    'touch-action': 'pan-y',
    children: systems.map(s => createElement('button', {
      key: s.id,
      slot: 'hotspot-' + s.id,
      className: 'v3d-hotspot' + (selected === s.id ? ' is-selected' : hovered === s.id ? ' is-hovered' : ''),
      'data-position': s.position,
      'data-normal': '0m 1m 0m',
      onMouseEnter: () => setHovered(s.id),
      onMouseLeave: () => setHovered(null),
      onClick: () => chooseSystem(s.id),
      'aria-label': s.label,
      title: s.label,
    }, s.label.split(' ')[0]))
  }) : null;

  return <section className="v3d-shell">
    <header className="v3d-topline"><div><span className="v3d-kicker">TUNCAR / DIGITAL TWIN</span><h2>{brand} {model} {year}</h2><p>Interactive 3D vehicle explorer · Generic reference model</p></div><span className="v3d-live">● 3D LAB</span></header>
    <div className="v3d-stage">
      {viewer}
      {!viewerReady && <div className="v3d-loading">Preparing the 3D vehicle viewer…</div>}
      {viewerReady && !modelLoaded && !modelError && <div className="v3d-loading">Loading realistic hatchback model…</div>}
      {modelError && <div className="v3d-loading v3d-error">The 3D model could not load. Check the connection and refresh.</div>}
      <div className="v3d-camera-controls" aria-label="Camera direction controls">
        <button type="button" onClick={() => rotate('up')} aria-label="Rotate view up" title="Rotate up">↑</button>
        <div><button type="button" onClick={() => rotate('left')} aria-label="Rotate view left" title="Rotate left">←</button><button type="button" onClick={() => rotate('down')} aria-label="Rotate view down" title="Rotate down">↓</button><button type="button" onClick={() => rotate('right')} aria-label="Rotate view right" title="Rotate right">→</button></div>
      </div>
      <div className="v3d-hint">DRAG TO ORBIT · USE ↑ ↓ ← → TO ROTATE · SCROLL TO ZOOM</div>
      {active&&<div className="v3d-selection"><span>SELECTED SUBSYSTEM</span><strong>{active.label}</strong><small>{active.detail}</small><small className="v3d-selection-note">Reference hotspot only — internal geometry is not yet separated in this model.</small><button onClick={()=>setSelected(null)}>← BACK TO VEHICLE</button></div>}
    </div>
    <nav className="v3d-system-row">{systems.map(s=><button key={s.id} className={selected===s.id?'chosen':hovered===s.id?'hovered':''} onMouseEnter={()=>setHovered(s.id)} onMouseLeave={()=>setHovered(null)} onClick={()=>chooseSystem(s.id)}><i/>{s.label}<span>↗</span></button>)}</nav>
    <footer className="v3d-footnote">3D base model: generic hatchback, CC0 1.0. Not an OEM-specific vehicle or a mechanically exploded assembly.</footer>
  </section>;
}
