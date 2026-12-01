import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { OrbitControls, PerformanceMonitor, Sparkles } from '@react-three/drei';
import { Bloom, EffectComposer, SMAA, Vignette } from '@react-three/postprocessing';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';
import { USE_GLB, GLB_PATH } from '../content/config';
import { powerTimeline } from '../lib/physics';
import { computeActCamera, getActFromProgress, getPartFlyCamera } from '../lib/scrollTimeline';
import { useExhibitStore } from '../state/useExhibitStore';
import { CAD_OVERLAY_DIMENSIONS, PART_METADATA, hToW, mm } from './params';
import { useSoftwareGl } from './softwareGl';
import { disposeProceduralTextures } from './proceduralTextures';
import { SiteEnvironment } from './SiteEnvironment';
import { HousingAndShield } from './HousingAndShield';
import { CoreAndPlug } from './CoreAndPlug';
import { LoopAndPower } from './LoopAndPower';

const DEFAULT_ORBIT_TARGET: [number, number, number] = [0, 1.4, 0];

export interface ProjectedOverlayPoint {
  readonly id: string;
  readonly label: string;
  readonly x1: number;
  readonly y1: number;
  readonly x2: number;
  readonly y2: number;
  readonly visible: boolean;
}

export interface ProjectedBalloonPoint {
  readonly index: number;
  readonly partNo: string;
  readonly name: string;
  readonly ax: number;
  readonly ay: number;
  readonly bx: number;
  readonly by: number;
  readonly visible: boolean;
}

export interface CadOverlaySnapshot {
  readonly dims: ProjectedOverlayPoint[];
  readonly balloons: ProjectedBalloonPoint[];
}

interface ThoriShieldSceneProps {
  readonly mode: 'home' | 'explore';
  readonly onOverlayUpdate?: (snapshot: CadOverlaySnapshot) => void;
}

function StudioPmremEnvironment({ intensity }: { readonly intensity: number }) {
  const { gl } = useThree();
  const envTex = useMemo(() => {
    const pmrem = new THREE.PMREMGenerator(gl);
    const envScene = new THREE.Scene();
    envScene.background = new THREE.Color('#07080A');

    const addPanel = (
      colorHex: string,
      emissiveIntensity: number,
      scale: [number, number],
      pos: [number, number, number],
      rot?: [number, number, number],
    ) => {
      const geo = new THREE.PlaneGeometry(scale[0], scale[1]);
      const c = new THREE.Color(colorHex).multiplyScalar(emissiveIntensity);
      const mat = new THREE.MeshBasicMaterial({ color: c, side: THREE.DoubleSide });
      const mesh = new THREE.Mesh(geo, mat);
      mesh.position.set(pos[0], pos[1], pos[2]);
      if (rot) mesh.rotation.set(rot[0], rot[1], rot[2]);
      envScene.add(mesh);
    };

    addPanel('#BFD3E6', 6, [10, 3], [-12, 4, -8]);
    addPanel('#BFD3E6', 6, [10, 3], [12, 4, -8]);
    addPanel('#ECE9E2', 2.5, [14, 6], [0, 10, 0], [Math.PI / 2, 0, 0]);
    addPanel('#232830', 0.8, [14, 8], [0, -3, 0], [-Math.PI / 2, 0, 0]);

    const rt = pmrem.fromScene(envScene, 0.04);
    envScene.traverse((obj) => {
      if (obj instanceof THREE.Mesh) {
        obj.geometry.dispose();
        (obj.material as THREE.Material).dispose();
      }
    });
    pmrem.dispose();
    return rt;
  }, [gl]);

  useEffect(() => {
    return () => {
      envTex.dispose();
    };
  }, [envTex]);

  useFrame((state) => {
    if (state.scene.environment !== envTex.texture) {
      state.scene.environment = envTex.texture;
    }
    state.scene.environmentIntensity = intensity;
  });

  return null;
}

function OptionalGlbModel({ onSelectPart }: { readonly onSelectPart: (partNo: string) => void }) {
  const [group, setGroup] = useState<THREE.Group | null>(null);

  useEffect(() => {
    let cancelled = false;
    import('three/examples/jsm/loaders/GLTFLoader.js')
      .then(({ GLTFLoader }) => {
        const loader = new GLTFLoader();
        loader.load(
          GLB_PATH,
          (gltf) => {
            if (cancelled) return;
            gltf.scene.traverse((obj) => {
              const match = obj.name.match(/TS-[A-Z0-9]{3}/);
              if (match) {
                obj.userData.partNo = match[0];
                obj.userData.cdv = true;
              }
            });
            setGroup(gltf.scene);
          },
          undefined,
          () => {
            // Silently ignore if GLB unavailable
          },
        );
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, []);

  if (!group) return null;
  return (
    <primitive
      object={group}
      onClick={(e: { stopPropagation: () => void; object: THREE.Object3D }) => {
        e.stopPropagation();
        let cur: THREE.Object3D | null = e.object;
        while (cur) {
          if (typeof cur.userData?.partNo === 'string') {
            onSelectPart(cur.userData.partNo);
            break;
          }
          cur = cur.parent;
        }
      }}
    />
  );
}

function SceneRig({
  mode,
  isSoftwareGl,
  onOverlayUpdate,
}: {
  readonly mode: 'home' | 'explore';
  readonly isSoftwareGl: boolean;
  readonly onOverlayUpdate?: (snapshot: CadOverlaySnapshot) => void;
}) {
  const { size, invalidate } = useThree();
  const controlsRef = useRef<OrbitControlsImpl | null>(null);
  const lookTargetRef = useRef(new THREE.Vector3(0, 2.0, 0.5));
  const lastReadoutRef = useRef(0);
  const cameraRef = useRef<THREE.Camera | null>(null);
  const afterDrawTimerRef = useRef<number>(0);
  const afterDrawPendingRef = useRef(false);
  const hadOverlayRef = useRef(false);
  const lastCamKeyRef = useRef('');
  const lastOverlayKeyRef = useRef('');

  const scrollProgress = useExhibitStore((s) => s.scrollProgress);
  const activeActIndex = useExhibitStore((s) => s.activeActIndex);
  const activeTourPart = useExhibitStore((s) => s.activeTourPart);
  const selectedPartNo = useExhibitStore((s) => s.selectedPartNo);
  const setSelectedPartNo = useExhibitStore((s) => s.setSelectedPartNo);
  const explodeAmount = useExhibitStore((s) => s.explodeAmount);
  const sectionAxis = useExhibitStore((s) => s.sectionAxis);
  const sectionPos = useExhibitStore((s) => s.sectionPos);
  const cadView = useExhibitStore((s) => s.cadView);
  const functionColours = useExhibitStore((s) => s.functionColours);
  const glassHousing = useExhibitStore((s) => s.glassHousing);
  const flowActive = useExhibitStore((s) => s.flowActive);
  const flowSpeed = useExhibitStore((s) => s.flowSpeed);
  const flowPaused = useExhibitStore((s) => s.flowPaused);
  const flowStepNonce = useExhibitStore((s) => s.flowStepNonce);
  const cutPowerTriggered = useExhibitStore((s) => s.cutPowerTriggered);
  const cutPowerElapsed = useExhibitStore((s) => s.cutPowerElapsed);
  const advanceCutPower = useExhibitStore((s) => s.advanceCutPower);
  const pauseMotion = useExhibitStore((s) => s.pauseMotion);
  const osReducedMotion = useExhibitStore((s) => s.osReducedMotion);
  const qualityTier = useExhibitStore((s) => s.qualityTier);
  const setCameraReadout = useExhibitStore((s) => s.setCameraReadout);
  const resetCameraNonce = useExhibitStore((s) => s.resetCameraNonce);

  const reduced = pauseMotion || osReducedMotion;

  // Clipping plane updated inside useFrame via state.gl so R3F hook values are not mutated directly
  const clipPlane = useMemo(() => new THREE.Plane(new THREE.Vector3(-1, 0, 0), 0), []);

  // Trigger camera fly-to in explore mode when selectedPartNo or resetCameraNonce changes
  const flyTargetRef = useRef<{ pos: THREE.Vector3; target: THREE.Vector3 } | null>(null);
  useEffect(() => {
    if (mode !== 'explore') return;
    if (selectedPartNo) {
      const part = PART_METADATA.find((p) => p.partNo === selectedPartNo);
      if (part) {
        const fly = getPartFlyCamera(part.index, explodeAmount);
        flyTargetRef.current = {
          pos: new THREE.Vector3(...fly.pos),
          target: new THREE.Vector3(...fly.target),
        };
      }
    }
  }, [mode, selectedPartNo, explodeAmount]);

  useEffect(() => {
    if (mode !== 'explore' || resetCameraNonce === 0) return;
    flyTargetRef.current = {
      pos: new THREE.Vector3(-11.5, 4.2, 12.0),
      target: new THREE.Vector3(0, 1.4, 0),
    };
  }, [mode, resetCameraNonce]);

  // Keyboard navigation in /explore (Arrows orbit, +/- zoom)
  useEffect(() => {
    if (mode !== 'explore') return;
    const onKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;
      const ctrl = controlsRef.current;
      const cam = cameraRef.current;
      if (!ctrl || !cam) return;
      const offset = cam.position.clone().sub(ctrl.target);
      const sph = new THREE.Spherical().setFromVector3(offset);
      let handled = true;
      if (e.key === 'ArrowLeft') sph.theta -= 0.14;
      else if (e.key === 'ArrowRight') sph.theta += 0.14;
      else if (e.key === 'ArrowUp') sph.phi = Math.max(0.15, sph.phi - 0.1);
      else if (e.key === 'ArrowDown') sph.phi = Math.min(Math.PI * 0.48, sph.phi + 0.1);
      else if (e.key === '+' || e.key === '=') sph.radius = Math.max(1.5, sph.radius * 0.88);
      else if (e.key === '-' || e.key === '_') sph.radius = Math.min(40, sph.radius * 1.14);
      else handled = false;
      if (handled) {
        e.preventDefault();
        offset.setFromSpherical(sph);
        cam.position.copy(ctrl.target).add(offset);
        ctrl.update();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [mode]);

  // Derive scroll-driven states on Home
  const scrollInfo = getActFromProgress(scrollProgress);
  const isHome = mode === 'home';

  const heroMix = useMemo(() => {
    if (!isHome || cadView !== 'off') return 0;
    if (scrollInfo.actIndex === 1) {
      if (scrollInfo.localProgress <= 0.6) return 1;
      return Math.max(0, 1 - (scrollInfo.localProgress - 0.6) / 0.4);
    }
    return 0;
  }, [isHome, cadView, scrollInfo.actIndex, scrollInfo.localProgress]);

  const effectiveExplode = useMemo(() => {
    if (!isHome) return explodeAmount;
    if (scrollInfo.actIndex !== 2) return 0;
    const vh = scrollInfo.localProgress * 720;
    if (vh <= 150) return Math.min(1, vh / 120);
    if (vh >= 670) return Math.max(0, 1 - (vh - 670) / 50);
    return 1;
  }, [isHome, explodeAmount, scrollInfo.actIndex, scrollInfo.localProgress]);

  const effectiveGlass = isHome
    ? scrollInfo.actIndex === 2 || scrollInfo.actIndex === 5 || scrollInfo.actIndex === 9
    : glassHousing;

  const isCutPowerAct = (isHome && scrollInfo.actIndex === 8) || cutPowerTriggered;
  const effectiveSectionMode = isCutPowerAct ? 'wedge' : sectionAxis;
  const cutTimeline = useMemo(
    () => (cutPowerTriggered ? powerTimeline(cutPowerElapsed) : null),
    [cutPowerTriggered, cutPowerElapsed],
  );

  const fogColorHex = useMemo(
    () => `#${new THREE.Color('#07080A').lerp(new THREE.Color('#0E1624'), heroMix).getHexString()}`,
    [heroMix],
  );

  // Invalidate on demand whenever state changes in software-WebGL mode
  useEffect(() => {
    if (!isSoftwareGl) return;
    invalidate();
  }, [
    isSoftwareGl,
    invalidate,
    mode,
    scrollProgress,
    activeActIndex,
    activeTourPart,
    selectedPartNo,
    explodeAmount,
    sectionAxis,
    sectionPos,
    cadView,
    functionColours,
    glassHousing,
    flowActive,
    flowPaused,
    flowStepNonce,
    cutPowerTriggered,
    resetCameraNonce,
  ]);

  useEffect(() => {
    return () => {
      window.clearTimeout(afterDrawTimerRef.current);
      afterDrawPendingRef.current = false;
    };
  }, []);

  // Temp vectors for CAD projection
  const projA = useMemo(() => new THREE.Vector3(), []);
  const projB = useMemo(() => new THREE.Vector3(), []);

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);
    const cam = state.camera;
    cameraRef.current = cam;

    // Sync section clipping plane
    if (sectionAxis === 'x' || sectionAxis === 'y' || sectionAxis === 'z') {
      state.gl.localClippingEnabled = true;
      if (sectionAxis === 'x') {
        clipPlane.set(new THREE.Vector3(-1, 0, 0), sectionPos * 6.2);
      } else if (sectionAxis === 'y') {
        clipPlane.set(new THREE.Vector3(0, -1, 0), 1.6 + sectionPos * 1.8);
      } else {
        clipPlane.set(new THREE.Vector3(0, 0, -1), sectionPos * 1.5);
      }
      state.gl.clippingPlanes = [clipPlane];
    } else if (state.gl.clippingPlanes.length > 0) {
      state.gl.clippingPlanes = [];
    }

    let needsAnotherFrame = false;

    if (cutPowerTriggered && !pauseMotion) {
      advanceCutPower(isSoftwareGl ? Math.max(dt, Math.min(delta, 0.75)) : dt);
      if (cutPowerElapsed < 13.5) {
        needsAnotherFrame = true;
      }
    }

    if (isHome) {
      let cutY: number | undefined;
      if (cutPowerTriggered && cutPowerElapsed >= 6.5) {
        const descT = Math.min(1, (cutPowerElapsed - 6.5) / 4.5);
        cutY = THREE.MathUtils.lerp(1.6, -0.9, descT);
      }
      const targetCam = computeActCamera(
        scrollInfo.actIndex,
        scrollInfo.localProgress,
        scrollInfo.tourPart,
        cutY,
      );

      let tx = targetCam.pos[0];
      const ty = targetCam.pos[1];
      let tz = targetCam.pos[2];

      // Act 01 subtle +/-0.5m drift over 12s (skip continuous idle drift under software WebGL)
      if (scrollInfo.actIndex === 1 && !reduced && !isSoftwareGl && scrollInfo.localProgress < 0.5) {
        const drift = Math.sin((state.clock.elapsedTime * Math.PI * 2) / 12) * 0.5;
        tx += drift;
        tz += drift * 0.4;
      }

      if (isSoftwareGl || reduced) {
        cam.position.set(tx, Math.max(-2.75, ty), tz);
        lookTargetRef.current.set(targetCam.target[0], targetCam.target[1], targetCam.target[2]);
        if (cam instanceof THREE.PerspectiveCamera) {
          cam.fov = targetCam.fov;
          cam.updateProjectionMatrix();
        }
      } else {
        const lambda = 4;
        cam.position.x = THREE.MathUtils.damp(cam.position.x, tx, lambda, dt);
        cam.position.y = Math.max(-2.75, THREE.MathUtils.damp(cam.position.y, ty, lambda, dt));
        cam.position.z = THREE.MathUtils.damp(cam.position.z, tz, lambda, dt);

        lookTargetRef.current.x = THREE.MathUtils.damp(lookTargetRef.current.x, targetCam.target[0], lambda, dt);
        lookTargetRef.current.y = THREE.MathUtils.damp(lookTargetRef.current.y, targetCam.target[1], lambda, dt);
        lookTargetRef.current.z = THREE.MathUtils.damp(lookTargetRef.current.z, targetCam.target[2], lambda, dt);

        if (cam instanceof THREE.PerspectiveCamera) {
          cam.fov = THREE.MathUtils.damp(cam.fov, targetCam.fov, lambda, dt);
          cam.updateProjectionMatrix();
        }
      }
      cam.lookAt(lookTargetRef.current);
    } else if (flyTargetRef.current && controlsRef.current) {
      const fly = flyTargetRef.current;
      if (isSoftwareGl || reduced) {
        cam.position.copy(fly.pos);
        controlsRef.current.target.copy(fly.target);
        controlsRef.current.update();
        flyTargetRef.current = null;
      } else {
        cam.position.lerp(fly.pos, Math.min(1, dt * 6));
        controlsRef.current.target.lerp(fly.target, Math.min(1, dt * 6));
        controlsRef.current.update();
        if (cam.position.distanceTo(fly.pos) < 0.05) {
          flyTargetRef.current = null;
        }
      }
    }

    if (flowActive && !flowPaused && !reduced) {
      needsAnotherFrame = true;
    }

    if (isSoftwareGl && needsAnotherFrame && !afterDrawPendingRef.current) {
      afterDrawPendingRef.current = true;
      const glCtx = state.gl.getContext() as WebGL2RenderingContext;
      const sync = glCtx.fenceSync ? glCtx.fenceSync(glCtx.SYNC_GPU_COMMANDS_COMPLETE, 0) : null;
      glCtx.flush();
      const scheduleNext = () => {
        afterDrawPendingRef.current = false;
        invalidate();
      };
      const poll = () => {
        if (!sync || !glCtx.getSyncParameter) {
          afterDrawTimerRef.current = window.setTimeout(scheduleNext, 80);
          return;
        }
        const status = glCtx.getSyncParameter(sync, glCtx.SYNC_STATUS);
        if (status === glCtx.UNSIGNALED) {
          afterDrawTimerRef.current = window.setTimeout(poll, 5);
        } else {
          glCtx.deleteSync(sync);
          afterDrawTimerRef.current = window.setTimeout(scheduleNext, 80);
        }
      };
      afterDrawTimerRef.current = window.setTimeout(poll, 5);
    }

    // Throttled camera readout & CAD overlay update (~12 Hz, deduplicated)
    const now = performance.now();
    if (isSoftwareGl || now - lastReadoutRef.current > 80) {
      lastReadoutRef.current = now;
      const camKey = `${cam.position.x.toFixed(1)},${cam.position.y.toFixed(1)},${cam.position.z.toFixed(1)}`;
      if (camKey !== lastCamKeyRef.current) {
        lastCamKeyRef.current = camKey;
        setCameraReadout(cam.position.x, cam.position.y, cam.position.z);
      }

      if (onOverlayUpdate) {
        const showDims = cadView !== 'off';
        const showTourBalloon =
          cadView !== 'off' ||
          (isHome && scrollInfo.actIndex === 2 && effectiveExplode > 0.4) ||
          (!isHome && selectedPartNo !== null);

        if (!showDims && !showTourBalloon) {
          if (hadOverlayRef.current) {
            hadOverlayRef.current = false;
            lastOverlayKeyRef.current = '';
            onOverlayUpdate({ dims: [], balloons: [] });
          }
        } else {
          hadOverlayRef.current = true;
          const dims: ProjectedOverlayPoint[] = showDims
            ? CAD_OVERLAY_DIMENSIONS.map((d) => {
                const [ax, ay, az] = hToW(d.aH);
                const [bx, by, bz] = hToW(d.bH);
                projA.set(ax, ay, az).project(cam);
                projB.set(bx, by, bz).project(cam);
                const visible = projA.z < 1 && projB.z < 1;
                return {
                  id: d.id,
                  label: d.label,
                  x1: (projA.x * 0.5 + 0.5) * size.width,
                  y1: (-projA.y * 0.5 + 0.5) * size.height,
                  x2: (projB.x * 0.5 + 0.5) * size.width,
                  y2: (-projB.y * 0.5 + 0.5) * size.height,
                  visible,
                };
              })
            : [];

          const balloons: ProjectedBalloonPoint[] = [];
          if (showTourBalloon) {
            const activeMetaList =
              cadView !== 'off'
                ? PART_METADATA
                : isHome
                  ? [PART_METADATA[Math.max(0, Math.min(12, scrollInfo.tourPart - 1))]!]
                  : PART_METADATA.filter((p) => p.partNo === selectedPartNo);

            for (const p of activeMetaList) {
              const isWorld = p.partNo === 'TS-C00' || p.partNo === 'TS-B00';
              const wy = isWorld
                ? mm(p.focusH_mm[1] + p.explodeH_mm[1] * effectiveExplode)
                : mm(p.focusH_mm[1] + 750 + p.explodeH_mm[1] * effectiveExplode);
              const wx = mm(p.focusH_mm[0] + p.explodeH_mm[0] * effectiveExplode);
              const wz = mm(p.focusH_mm[2] + p.explodeH_mm[2] * effectiveExplode);
              projA.set(wx, wy, wz).project(cam);
              const ax = (projA.x * 0.5 + 0.5) * size.width;
              const ay = (-projA.y * 0.5 + 0.5) * size.height;
              const bx = Math.min(size.width - 110, Math.max(80, ax + 54));
              const by = Math.max(78, ay - 56);
              balloons.push({
                index: p.index,
                partNo: p.partNo,
                name: p.name,
                ax,
                ay,
                bx,
                by,
                visible: projA.z < 1 && ax > 0 && ax < size.width,
              });
            }
          }
          const overlayKey = `${cadView}|${dims.map((d) => `${Math.round(d.x1)},${Math.round(d.y1)},${d.visible ? 1 : 0}`).join(';')}|${balloons.map((b) => `${b.partNo}:${Math.round(b.ax)},${Math.round(b.ay)},${b.visible ? 1 : 0}`).join(';')}`;
          if (overlayKey !== lastOverlayKeyRef.current) {
            lastOverlayKeyRef.current = overlayKey;
            onOverlayUpdate({ dims, balloons });
          }
        }
      }
    }
  });

  const machineAlphaDim =
    isHome && (activeActIndex === 3 || activeActIndex === 4 || activeActIndex === 6 || activeActIndex === 7);

  const activePartSel =
    isHome && scrollInfo.actIndex === 2 && effectiveExplode > 0.5
      ? PART_METADATA[Math.max(0, Math.min(12, scrollInfo.tourPart - 1))]?.partNo ?? null
      : selectedPartNo;

  const dimOthers =
    (isHome && scrollInfo.actIndex === 2 && effectiveExplode > 0.5) || (!isHome && selectedPartNo !== null);

  const flowOn = (isHome && scrollInfo.actIndex === 5) || (!isHome && flowActive);
  const powerLineOn = isHome && scrollInfo.actIndex === 5;

  const vesselLevel = cutTimeline ? cutTimeline.vesselLevel : 1;
  const plugTemp = cutTimeline ? cutTimeline.plugTemp : 0;
  const plugMorph = cutTimeline ? cutTimeline.plugMorph : 0;
  const drainFlow = cutTimeline ? cutTimeline.drainFlow : 0;
  const tankLevels = cutTimeline ? cutTimeline.tankLevel : ([0, 0, 0, 0, 0, 0] as const);
  const fanRpm = cutTimeline ? cutTimeline.fanRpm : 1;
  const neutronCount = cutTimeline ? cutTimeline.neutronCount : 36;
  const lightMul = cutTimeline ? cutTimeline.lights : 1;

  // H-frame group sits at W (0, 0.75, 0)
  return (
    <>
      {cadView === 'paper' && <color attach="background" args={['#F3F1EA']} />}
      {cadView === 'dark' && <color attach="background" args={['#07080A']} />}
      {cadView === 'off' && (
        <fogExp2 attach="fog" args={[fogColorHex, heroMix > 0.05 ? 0.013 : 0.018]} />
      )}
      <StudioPmremEnvironment intensity={0.9 * lightMul} />

      <directionalLight
        position={[-10, 12, 9]}
        intensity={1.2 * lightMul}
        color="#ECE9E2"
        castShadow={!isSoftwareGl && qualityTier !== 'LOW'}
        shadow-mapSize-width={qualityTier === 'HIGH' ? 2048 : 1024}
        shadow-mapSize-height={qualityTier === 'HIGH' ? 2048 : 1024}
        shadow-camera-near={1}
        shadow-camera-far={45}
        shadow-camera-left={-12}
        shadow-camera-right={12}
        shadow-camera-top={10}
        shadow-camera-bottom={-6}
      />

      {heroMix > 0.02 && (
        <>
          <directionalLight position={[-28, 2.2, -16]} intensity={2.2 * heroMix} color="#FFB27A" />
          <hemisphereLight args={['#1B2A44', '#0E1420', 0.5 * heroMix]} />
        </>
      )}

      <SiteEnvironment
        heroMix={heroMix}
        qualityTier={qualityTier}
        isSoftwareGl={isSoftwareGl}
        cadView={cadView}
        cutPowerMode={isCutPowerAct}
      />

      {/* H-frame group at W (0, 0.75, 0) */}
      <group
        position={[0, mm(750), 0]}
        scale={machineAlphaDim ? 0.96 : 1}
        onClick={(e) => {
          if (mode !== 'explore') return;
          e.stopPropagation();
          let cur: THREE.Object3D | null = e.object;
          while (cur) {
            if (typeof cur.userData?.partNo === 'string') {
              setSelectedPartNo(cur.userData.partNo);
              break;
            }
            cur = cur.parent;
          }
        }}
      >
        {USE_GLB ? (
          <OptionalGlbModel onSelectPart={setSelectedPartNo} />
        ) : (
          <>
            <HousingAndShield
              glassHousing={effectiveGlass || machineAlphaDim}
              explodeFactor={effectiveExplode}
              selectedPartNo={activePartSel}
              dimOthers={dimOthers}
              functionColours={functionColours}
              cadView={cadView}
              sectionMode={effectiveSectionMode}
              heroDoorGlow={heroMix}
              drawInTrigger={`${activeTourPart}-${cadView}`}
              reducedMotion={reduced}
            />
            <CoreAndPlug
              explodeFactor={effectiveExplode}
              selectedPartNo={activePartSel}
              dimOthers={dimOthers}
              functionColours={functionColours}
              cadView={cadView}
              sectionMode={effectiveSectionMode}
              vesselLevel={vesselLevel}
              plugTemp={plugTemp}
              plugMorph={plugMorph}
              drainFlow={drainFlow}
              tankLevels={tankLevels}
              fanRpm={fanRpm}
              neutronCount={neutronCount}
              pauseMotion={reduced}
            />
            <LoopAndPower
              explodeFactor={effectiveExplode}
              selectedPartNo={activePartSel}
              dimOthers={dimOthers}
              functionColours={functionColours}
              cadView={cadView}
              flowActive={flowOn}
              flowSpeed={flowSpeed}
              flowPaused={flowPaused}
              flowStepNonce={flowStepNonce}
              powerLineActive={powerLineOn}
              cutPowerTriggered={cutPowerTriggered}
              pauseMotion={reduced}
            />
          </>
        )}
      </group>

      {qualityTier !== 'LOW' && !isSoftwareGl && !reduced && cadView === 'off' && (
        <Sparkles count={400} scale={[22, 8, 14]} size={1.2} speed={0.18} opacity={0.14} color="#ECE9E2" />
      )}

      {mode === 'explore' && (
        <OrbitControls
          ref={controlsRef}
          enableDamping={!isSoftwareGl}
          dampingFactor={0.08}
          minDistance={1.5}
          maxDistance={40}
          maxPolarAngle={Math.PI * 0.48}
          target={DEFAULT_ORBIT_TARGET}
        />
      )}

      {!isSoftwareGl && qualityTier !== 'LOW' && cadView === 'off' && (
        <EffectComposer multisampling={0}>
          <Bloom mipmapBlur luminanceThreshold={0.85} luminanceSmoothing={0.2} intensity={0.7} radius={0.7} />
          <SMAA />
          <Vignette eskil={false} offset={0.3} darkness={0.6} />
        </EffectComposer>
      )}
    </>
  );
}

export default function ThoriShieldScene({ mode, onOverlayUpdate }: ThoriShieldSceneProps) {
  const isSoftwareGl = useSoftwareGl();
  const webglFailed = useExhibitStore((s) => s.webglFailed);
  const setWebglFailed = useExhibitStore((s) => s.setWebglFailed);
  const setLoaderProgress = useExhibitStore((s) => s.setLoaderProgress);
  const setLoaderDone = useExhibitStore((s) => s.setLoaderDone);
  const setQualityTier = useExhibitStore((s) => s.setQualityTier);
  const qualityTier = useExhibitStore((s) => s.qualityTier);
  const activeActIndex = useExhibitStore((s) => s.activeActIndex);

  useEffect(() => {
    const isNarrow = typeof window !== 'undefined' && window.innerWidth < 860;
    if (isSoftwareGl || isNarrow) {
      setQualityTier(isNarrow ? 'LOW' : 'MEDIUM');
    }
    return () => {
      disposeProceduralTextures();
    };
  }, [isSoftwareGl, setQualityTier]);

  const handleCreated = useCallback(
    ({ gl }: { gl: THREE.WebGLRenderer }) => {
      gl.toneMapping = THREE.ACESFilmicToneMapping;
      gl.toneMappingExposure = 0.95;
      gl.setClearAlpha(0);
      setLoaderProgress(1);
      window.setTimeout(() => setLoaderDone(true), 220);

      const canvas = gl.domElement;
      canvas.addEventListener('webglcontextlost', (e) => {
        e.preventDefault();
        setWebglFailed(true);
      });
    },
    [setLoaderProgress, setLoaderDone, setWebglFailed],
  );

  // Check WebGL2 capability before mounting Canvas
  useEffect(() => {
    try {
      const testCanvas = document.createElement('canvas');
      const gl2 = testCanvas.getContext('webgl2');
      if (!gl2) {
        setWebglFailed(true);
        setLoaderProgress(1);
        setLoaderDone(true);
      } else {
        gl2.getExtension('WEBGL_lose_context')?.loseContext();
      }
    } catch {
      setWebglFailed(true);
      setLoaderProgress(1);
      setLoaderDone(true);
    }
  }, [setWebglFailed, setLoaderProgress, setLoaderDone]);

  const dimBackdrop =
    mode === 'home' &&
    (activeActIndex === 3 || activeActIndex === 4 || activeActIndex === 6 || activeActIndex === 7);

  if (webglFailed) {
    return (
      <div
        className={`canvas-stage ${mode === 'explore' ? 'canvas-stage--interactive' : ''}`}
        aria-hidden="true"
      >
        <svg viewBox="0 0 1200 600" width="100%" height="100%" preserveAspectRatio="xMidYMid meet">
          <g stroke="#ECE9E2" strokeWidth="1" fill="none" opacity="0.35">
            <rect x="200" y="210" width="800" height="170" />
            <rect x="240" y="235" width="140" height="125" />
            <circle cx="310" cy="297" r="42" stroke="#FF8A1F" />
            <rect x="460" y="268" width="190" height="45" />
            <rect x="700" y="255" width="210" height="68" />
          </g>
        </svg>
      </div>
    );
  }

  return (
    <div
      className={`canvas-stage ${mode === 'explore' ? 'canvas-stage--interactive' : ''}`}
      aria-hidden="true"
      data-quality={qualityTier}
      style={{ opacity: dimBackdrop ? 0.15 : 1, transition: 'opacity 400ms ease' }}
    >
      <Canvas
        frameloop={isSoftwareGl ? 'demand' : 'always'}
        shadows={!isSoftwareGl && qualityTier !== 'LOW'}
        dpr={isSoftwareGl ? 1 : [1, 1.75]}
        gl={{
          antialias: false,
          alpha: true,
          powerPreference: 'high-performance',
        }}
        camera={{ position: [-13, 3.4, 13.5], fov: 30, near: 0.1, far: 160 }}
        onCreated={handleCreated}
      >
        {!isSoftwareGl && (
          <PerformanceMonitor
            onDecline={() => setQualityTier(qualityTier === 'HIGH' ? 'MEDIUM' : 'LOW')}
          />
        )}
        <SceneRig mode={mode} isSoftwareGl={isSoftwareGl} onOverlayUpdate={onOverlayUpdate} />
      </Canvas>
    </div>
  );
}
