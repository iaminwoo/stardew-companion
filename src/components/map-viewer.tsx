"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { TransformComponent, TransformWrapper } from "react-zoom-pan-pinch";

const MIN_ZOOM = 1;
const MAX_ZOOM = 5;

function initialOffset(viewSize: number, imageSize: number, zoom: number, center: number) {
  const scaled = imageSize * zoom;
  if (scaled <= viewSize) return (viewSize - scaled) / 2;
  return Math.max(viewSize - scaled, Math.min(0, viewSize / 2 - scaled * center));
}

export default function MapViewer({ src, name, initialZoom, initialCenter }: { src: string; name: string; initialZoom: number; initialCenter: { x: number; y: number } }) {
  const viewportRef = useRef<HTMLDivElement>(null);
  const [viewport, setViewport] = useState<{ width: number; height: number } | null>(null);
  const [image, setImage] = useState<{ width: number; height: number } | null>(null);
  const [failed, setFailed] = useState(false);
  const [limits, setLimits] = useState({ min: false, max: false });

  useEffect(() => {
    const element = viewportRef.current;
    if (!element) return;
    const column = element.closest<HTMLElement>(".dashboard-column");
    let active = true;
    const update = () => {
      if (!active) return;
      const bounds = element.getBoundingClientRect();
      if (bounds.width <= 6) return;
      const width = Math.round(bounds.width) - 6;
      const dashboard = window.matchMedia("(min-width: 1024px)").matches;
      const navHeight = document.querySelector(".bottom-nav")?.getBoundingClientRect().height ?? 0;
      const height = dashboard && column
        ? Math.max(180, Math.floor(column.clientHeight * 0.6))
        : Math.max(180, Math.floor((window.innerHeight - bounds.top - navHeight - 62) * 0.9));
      setViewport((old) => old?.width === width && old.height === height ? old : { width, height });
    };
    const observer = new ResizeObserver(update);
    observer.observe(element);
    if (column) observer.observe(column);
    window.addEventListener("resize", update);
    window.visualViewport?.addEventListener("resize", update);
    queueMicrotask(update);
    return () => { active = false; observer.disconnect(); window.removeEventListener("resize", update); window.visualViewport?.removeEventListener("resize", update); };
  }, []);

  useEffect(() => {
    let active = true;
    const source = new window.Image();
    source.onload = () => { if (active) setImage({ width: source.naturalWidth, height: source.naturalHeight }); };
    source.onerror = () => { if (active) setFailed(true); };
    source.src = src;
    return () => { active = false; };
  }, [src]);

  const fit = viewport && image ? Math.min(viewport.width / image.width, (viewport.height - 6) / image.height) : 0;
  const width = image ? image.width * fit : 0;
  const height = image ? image.height * fit : 0;

  return <div className="map-viewer" ref={viewportRef}>
    {failed ? <p>지도 이미지를 불러올 수 없습니다.</p> : viewport && image && width > 0 && <TransformWrapper initialScale={initialZoom} initialPositionX={initialOffset(viewport.width, width, initialZoom, initialCenter.x)} initialPositionY={initialOffset(viewport.height - 6, height, initialZoom, initialCenter.y)} minScale={MIN_ZOOM} maxScale={MAX_ZOOM} centerZoomedOut limitToBounds disablePadding doubleClick={{ mode: "zoomIn" }} onTransform={(_, state) => setLimits((old) => {
      const min = state.scale <= MIN_ZOOM + 0.001, max = state.scale >= MAX_ZOOM - 0.001;
      return old.min === min && old.max === max ? old : { min, max };
    })}>
      {({ zoomIn, zoomOut, centerView }) => <>
        <div className="map-viewer-frame" style={{ height: viewport.height }}>
          <TransformComponent wrapperClass="map-viewer-window" contentClass="map-viewer-content">
            <Image src={src} alt={`${name} 지도`} width={image.width} height={image.height} unoptimized loading="eager" draggable={false} style={{ width, height }} />
          </TransformComponent>
        </div>
        <div className="map-viewer-controls" aria-label="지도 조작">
          <button type="button" aria-label="축소" disabled={limits.min} onClick={() => void zoomOut()}>−</button>
          <button type="button" aria-label="확대" disabled={limits.max} onClick={() => void zoomIn()}>+</button>
          <button type="button" onClick={() => void centerView(MIN_ZOOM)}>전체 보기</button>
        </div>
      </>}
    </TransformWrapper>}
  </div>;
}
