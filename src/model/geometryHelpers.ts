import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

export function makeRoundedBox(
  w: number,
  h: number,
  d: number,
  radius = 0.005,
  segments = 2,
): RoundedBoxGeometry {
  return new RoundedBoxGeometry(w, h, d, segments, Math.min(radius, Math.min(w, h, d) * 0.25));
}

export function makeExtrudedAnnulus(
  outerR: number,
  innerR: number,
  depth: number,
  bevel = 0.004,
  curveSegments = 36,
): THREE.ExtrudeGeometry {
  const shape = new THREE.Shape();
  shape.absarc(0, 0, outerR, 0, Math.PI * 2, false);
  if (innerR > 0.001) {
    const hole = new THREE.Path();
    hole.absarc(0, 0, innerR, 0, Math.PI * 2, true);
    shape.holes.push(hole);
  }
  const geom = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: bevel > 0,
    bevelThickness: bevel,
    bevelSize: bevel,
    bevelSegments: 2,
    curveSegments,
  });
  geom.rotateX(Math.PI / 2);
  geom.translate(0, depth / 2, 0);
  return geom;
}

export function makeFilletedPipeCurve(
  pointsM: readonly THREE.Vector3[],
  filletRadiusM: number,
): THREE.CurvePath<THREE.Vector3> {
  const path = new THREE.CurvePath<THREE.Vector3>();
  if (pointsM.length < 2) return path;
  if (pointsM.length === 2) {
    path.add(new THREE.LineCurve3(pointsM[0]!.clone(), pointsM[1]!.clone()));
    return path;
  }

  let currentStart = pointsM[0]!.clone();
  for (let i = 1; i < pointsM.length - 1; i++) {
    const pPrev = pointsM[i - 1]!;
    const pCurr = pointsM[i]!;
    const pNext = pointsM[i + 1]!;

    const dirIn = new THREE.Vector3().subVectors(pCurr, pPrev);
    const lenIn = dirIn.length();
    const dirOut = new THREE.Vector3().subVectors(pNext, pCurr);
    const lenOut = dirOut.length();

    if (lenIn < 1e-5 || lenOut < 1e-5) continue;
    dirIn.divideScalar(lenIn);
    dirOut.divideScalar(lenOut);

    const r = Math.min(filletRadiusM, lenIn * 0.42, lenOut * 0.42);
    const trimIn = pCurr.clone().addScaledVector(dirIn, -r);
    const trimOut = pCurr.clone().addScaledVector(dirOut, r);

    if (currentStart.distanceTo(trimIn) > 1e-4) {
      path.add(new THREE.LineCurve3(currentStart.clone(), trimIn.clone()));
    }
    path.add(new THREE.QuadraticBezierCurve3(trimIn.clone(), pCurr.clone(), trimOut.clone()));
    currentStart = trimOut;
  }

  const last = pointsM[pointsM.length - 1]!;
  if (currentStart.distanceTo(last) > 1e-4) {
    path.add(new THREE.LineCurve3(currentStart.clone(), last.clone()));
  }
  return path;
}

export function mergeStaticGeometries(geometries: THREE.BufferGeometry[]): THREE.BufferGeometry {
  const normalized = geometries.map((g) => {
    const nonIdx = g.index ? g.toNonIndexed() : g.clone();
    if (!nonIdx.attributes.normal) {
      nonIdx.computeVertexNormals();
    }
    if (!nonIdx.attributes.uv && nonIdx.attributes.position) {
      const count = nonIdx.attributes.position.count;
      nonIdx.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(count * 2), 2));
    }
    return nonIdx;
  });
  const merged = mergeGeometries(normalized, false);
  for (const g of normalized) g.dispose();
  return merged;
}

export function tagPartMesh(
  obj: THREE.Object3D,
  partNo: string,
  name: string,
  assembly: string,
  materialId: string,
): void {
  obj.name = `${partNo}_${name}`;
  obj.userData = {
    partNo,
    assembly,
    materialId,
    cdv: true,
  };
}
