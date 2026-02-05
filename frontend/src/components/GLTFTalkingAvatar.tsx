import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { GLTFLoader } from 'three-stdlib';
import type { GLTF } from 'three-stdlib';

interface GLTFTalkingAvatarProps {
  modelUrl: string;
  speaking: boolean;
  mode: 'topic' | 'eli5' | null;
  lipSyncStrength: number;
  className?: string;
  onLoadError?: () => void;
}

type AvatarStatus = 'loading' | 'ready' | 'error';

const JAW_BONE_HINTS = ['jaw', 'chin', 'mouth'];
const HEAD_BONE_HINTS = ['head', 'neck'];
const MOUTH_MORPH_HINTS = ['viseme', 'mouthopen', 'aa', 'oh', 'ou', 'jawopen'];

const includesAny = (value: string, hints: string[]) => {
  const lowered = value.toLowerCase();
  return hints.some((hint) => lowered.includes(hint));
};

const GLTFTalkingAvatar = ({
  modelUrl,
  speaking,
  mode,
  lipSyncStrength,
  className,
  onLoadError,
}: GLTFTalkingAvatarProps) => {
  const hostRef = useRef<HTMLDivElement>(null);
  const speakingRef = useRef(speaking);
  const modeRef = useRef(mode);
  const lipSyncRef = useRef(lipSyncStrength);
  const errorNotifiedRef = useRef(false);
  const [status, setStatus] = useState<AvatarStatus>('loading');

  useEffect(() => {
    speakingRef.current = speaking;
  }, [speaking]);

  useEffect(() => {
    modeRef.current = mode;
  }, [mode]);

  useEffect(() => {
    lipSyncRef.current = lipSyncStrength;
  }, [lipSyncStrength]);

  useEffect(() => {
    if (!modelUrl) {
      setStatus('error');
      return;
    }

    const host = hostRef.current;
    if (!host) return;

    let disposed = false;
    let animationFrame = 0;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(28, 1, 0.1, 100);
    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    host.appendChild(renderer.domElement);

    scene.add(new THREE.AmbientLight(0xffffff, 0.85));
    const keyLight = new THREE.DirectionalLight(0xffffff, 1.3);
    keyLight.position.set(2, 3, 4);
    scene.add(keyLight);
    const rimLight = new THREE.DirectionalLight(0x7dd3fc, 0.7);
    rimLight.position.set(-2, 2, -3);
    scene.add(rimLight);

    const framing = {
      center: new THREE.Vector3(0, 1, 0),
      size: new THREE.Vector3(1, 2, 1),
      distance: 3,
    };

    let mixer: THREE.AnimationMixer | null = null;
    let jawBone: THREE.Bone | null = null;
    let headBone: THREE.Bone | null = null;
    let jawBaseRotation = 0;
    let headBaseX = 0;
    let headBaseY = 0;
    const mouthMorphTargets: Array<{ mesh: THREE.Mesh; index: number }> = [];
    const clock = new THREE.Clock();
    let currentMouth = 0;

    const resize = () => {
      const width = Math.max(1, host.clientWidth);
      const height = Math.max(1, host.clientHeight);
      renderer.setSize(width, height, false);
      camera.aspect = width / height;

      const fov = (camera.fov * Math.PI) / 180;
      const dominant = Math.max(framing.size.y, framing.size.x / Math.max(0.6, camera.aspect));
      framing.distance = (dominant / (2 * Math.tan(fov / 2))) * 1.45;
      camera.position.set(
        framing.center.x,
        framing.center.y + framing.size.y * 0.03,
        framing.center.z + framing.distance,
      );
      camera.near = Math.max(0.01, framing.distance / 100);
      camera.far = framing.distance * 100;
      camera.lookAt(framing.center.x, framing.center.y + framing.size.y * 0.06, framing.center.z);
      camera.updateProjectionMatrix();
    };

    const loader = new GLTFLoader();
    loader.load(
      modelUrl,
      (gltf: GLTF) => {
        if (disposed) return;

        const root = gltf.scene;
        const bounds = new THREE.Box3().setFromObject(root);
        const center = new THREE.Vector3();
        const size = new THREE.Vector3();
        bounds.getCenter(center);
        bounds.getSize(size);

        const targetHeight = 2.2;
        const scale = targetHeight / Math.max(0.1, size.y);
        root.scale.setScalar(scale);

        const scaledBounds = new THREE.Box3().setFromObject(root);
        const scaledCenter = new THREE.Vector3();
        const scaledSize = new THREE.Vector3();
        scaledBounds.getCenter(scaledCenter);
        scaledBounds.getSize(scaledSize);
        root.position.sub(scaledCenter);

        framing.center.set(0, 0, 0);
        framing.size.copy(scaledSize);

        root.traverse((object: THREE.Object3D) => {
          if ((object as THREE.Bone).isBone) {
            const bone = object as THREE.Bone;
            const name = bone.name.toLowerCase();
            if (!jawBone && includesAny(name, JAW_BONE_HINTS)) {
              jawBone = bone;
              jawBaseRotation = bone.rotation.x;
            }
            if (!headBone && includesAny(name, HEAD_BONE_HINTS)) {
              headBone = bone;
              headBaseX = bone.rotation.x;
              headBaseY = bone.rotation.y;
            }
          }

          if ((object as THREE.Mesh).isMesh) {
            const mesh = object as THREE.Mesh;
            const dictionary = mesh.morphTargetDictionary;
            const influences = mesh.morphTargetInfluences;
            if (dictionary && influences) {
              Object.entries(dictionary).forEach(([name, index]) => {
                if (includesAny(name, MOUTH_MORPH_HINTS)) {
                  mouthMorphTargets.push({ mesh, index: Number(index) });
                }
              });
            }
          }
        });

        if (gltf.animations.length > 0) {
          mixer = new THREE.AnimationMixer(root);
          const clip =
            THREE.AnimationClip.findByName(gltf.animations, 'Idle') ||
            THREE.AnimationClip.findByName(gltf.animations, 'idle') ||
            gltf.animations[0];
          mixer.clipAction(clip).play();
        }

        scene.add(root);
        resize();
        setStatus('ready');
      },
      undefined,
      () => {
        if (!disposed) setStatus('error');
      },
    );

    const render = () => {
      if (disposed) return;
      const delta = clock.getDelta();
      const elapsed = clock.elapsedTime;
      mixer?.update(delta);

      const targetMouth = speakingRef.current ? lipSyncRef.current : 0;
      currentMouth += (targetMouth - currentMouth) * Math.min(1, delta * 12);

      if (jawBone) {
        const boost = modeRef.current === 'eli5' ? 0.07 : 0;
        jawBone.rotation.x = jawBaseRotation + (currentMouth + boost) * 0.55;
      }
      if (headBone) {
        const nod = speakingRef.current ? 0.02 * Math.sin(elapsed * 6.4) : 0;
        const yaw = 0.035 * Math.sin(elapsed * 1.05);
        headBone.rotation.x = headBaseX + nod;
        headBone.rotation.y = headBaseY + yaw;
      }

      for (const { mesh, index } of mouthMorphTargets) {
        const influences = mesh.morphTargetInfluences;
        if (!influences) continue;
        influences[index] += (currentMouth - influences[index]) * Math.min(1, delta * 14);
      }

      resize();
      renderer.render(scene, camera);
      animationFrame = window.requestAnimationFrame(render);
    };

    render();
    window.addEventListener('resize', resize);

    return () => {
      disposed = true;
      window.removeEventListener('resize', resize);
      window.cancelAnimationFrame(animationFrame);
      mixer?.stopAllAction();
      scene.traverse((object: THREE.Object3D) => {
        if ((object as THREE.Mesh).isMesh) {
          const mesh = object as THREE.Mesh;
          mesh.geometry.dispose();
          const material = mesh.material as THREE.Material | THREE.Material[];
          if (Array.isArray(material)) material.forEach((entry) => entry.dispose());
          else material?.dispose();
        }
      });
      renderer.dispose();
      if (host.contains(renderer.domElement)) host.removeChild(renderer.domElement);
    };
  }, [modelUrl]);

  useEffect(() => {
    if (status === 'error' && !errorNotifiedRef.current) {
      errorNotifiedRef.current = true;
      onLoadError?.();
    }
  }, [status, onLoadError]);

  return (
    <div ref={hostRef} className={`relative overflow-hidden ${className || ''}`}>
      {status === 'loading' && (
        <div className="absolute inset-0 flex items-center justify-center bg-slate-100/80 text-slate-500 text-xs font-bold uppercase tracking-[0.15em]">
          Loading Avatar
        </div>
      )}
      {status === 'error' && (
        <div className="absolute inset-0 flex items-center justify-center bg-slate-200/80 text-slate-600 text-xs font-bold uppercase tracking-[0.15em]">
          Avatar Unavailable
        </div>
      )}
    </div>
  );
};

export default GLTFTalkingAvatar;
