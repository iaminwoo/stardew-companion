"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { TransformComponent, TransformWrapper } from "react-zoom-pan-pinch";

const DEFAULT_ZOOM = { initial: 2.5, min: 1, max: 5 };

export default function MapViewer({ src, name, zoom = DEFAULT_ZOOM }: { src: string; name: string; zoom?: { initial: number; min: number; max: number } }) {
  const viewportRef = useRef<HTMLDivElement>(null);
  const [viewport, setViewport] = useState<{ width: number; height: number } | null>(null);
  const [image, setImage] = useState<{ width: number; height: number } | null>(null);
  const [failed, setFailed] = useState(false);
  const [limits, setLimits] = useState({ min: false, max: false });

  useEffect(() => {
    const element = viewportRef.current;
    if (!element) return;
    let active = true;
    const update = () => {
      if (!active) return;
      const navHeight = document.querySelector(".bottom-nav")?.getBoundingClientRect().height ?? 0;
      const width = Math.round(element.getBoundingClientRect().width) - 6;
      const height = Math.max(180, Math.floor((window.innerHeight - element.getBoundingClientRect().top - navHeight - 62) * 0.9));
      setViewport((old) => old?.width === width && old.height === height ? old : { width, height });
    };
    const observer = new ResizeObserver(update);
    observer.observe(element);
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

  const fit = viewport && image ? Math.min(viewport.width / image.width, viewport.height / image.height) : 0;
  const width = image ? image.width * fit : 0;
  const height = image ? image.height * fit : 0;

  return <div className="map-viewer" ref={viewportRef}>
    {failed ? <p>지도 이미지를 불러올 수 없습니다.</p> : viewport && image && width > 0 && <TransformWrapper key={`${viewport.width}-${viewport.height}`} initialScale={zoom.initial} minScale={zoom.min} maxScale={zoom.max} centerOnInit centerZoomedOut limitToBounds disablePadding doubleClick={{ mode: "zoomIn" }} onTransform={(_, state) => setLimits((old) => {
      const min = state.scale <= zoom.min + 0.001, max = state.scale >= zoom.max - 0.001;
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
          <button type="button" onClick={() => void centerView(zoom.min)}>전체 보기</button>
        </div>
      </>}
    </TransformWrapper>}
  </div>;
}
