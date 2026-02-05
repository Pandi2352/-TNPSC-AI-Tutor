import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';

interface ThreeJSTalkingHeadProps {
  className?: string;
  skinColor?: string;
  eyeColor?: string;
  hairColor?: string;
  onReady?: () => void;
}

// Viseme types for mouth shapes
type Viseme = 'sil' | 'aa' | 'ee' | 'ih' | 'oh' | 'oo' | 'th' | 'ff' | 'pp' | 'ss' | 'ch' | 'nn' | 'rr' | 'dd';

// Mouth shape parameters for each viseme
const VISEME_SHAPES: Record<Viseme, { jawOpen: number; lipRound: number; lipWidth: number }> = {
  sil: { jawOpen: 0, lipRound: 0, lipWidth: 1 },      // Silence - mouth closed
  aa:  { jawOpen: 1, lipRound: 0.2, lipWidth: 1.2 },   // "ah" as in "father"
  ee:  { jawOpen: 0.4, lipRound: 0, lipWidth: 1.4 },   // "ee" as in "see"
  ih:  { jawOpen: 0.3, lipRound: 0, lipWidth: 1.2 },   // "ih" as in "sit"
  oh:  { jawOpen: 0.7, lipRound: 0.8, lipWidth: 0.8 }, // "oh" as in "go"
  oo:  { jawOpen: 0.4, lipRound: 1, lipWidth: 0.6 },   // "oo" as in "too"
  th:  { jawOpen: 0.2, lipRound: 0, lipWidth: 1 },     // "th" as in "think"
  ff:  { jawOpen: 0.1, lipRound: 0, lipWidth: 1.1 },   // "f/v" sounds
  pp:  { jawOpen: 0, lipRound: 0.3, lipWidth: 0.9 },   // "p/b/m" sounds
  ss:  { jawOpen: 0.2, lipRound: 0, lipWidth: 1.1 },   // "s/z" sounds
  ch:  { jawOpen: 0.3, lipRound: 0.5, lipWidth: 0.9 }, // "ch/sh" sounds
  nn:  { jawOpen: 0.2, lipRound: 0, lipWidth: 1 },     // "n" sound
  rr:  { jawOpen: 0.3, lipRound: 0.3, lipWidth: 1 },   // "r" sound
  dd:  { jawOpen: 0.3, lipRound: 0, lipWidth: 1 },     // "d/t" sounds
};

// Map characters/phonemes to visemes
const CHAR_TO_VISEME: Record<string, Viseme> = {
  'a': 'aa', 'à': 'aa', 'á': 'aa', 'â': 'aa',
  'e': 'ee', 'è': 'ee', 'é': 'ee', 'ê': 'ee',
  'i': 'ih', 'ì': 'ih', 'í': 'ih', 'î': 'ih', 'y': 'ih',
  'o': 'oh', 'ò': 'oh', 'ó': 'oh', 'ô': 'oh',
  'u': 'oo', 'ù': 'oo', 'ú': 'oo', 'û': 'oo', 'w': 'oo',
  'p': 'pp', 'b': 'pp', 'm': 'pp',
  'f': 'ff', 'v': 'ff',
  't': 'dd', 'd': 'dd', 'k': 'dd', 'g': 'dd',
  's': 'ss', 'z': 'ss', 'c': 'ss', 'x': 'ss',
  'n': 'nn', 'l': 'nn',
  'r': 'rr',
  'h': 'aa',
  'j': 'ch', 'q': 'dd',
  ' ': 'sil', '.': 'sil', ',': 'sil', '!': 'sil', '?': 'sil',
};

// Lip Sync Engine
class LipSyncEngine {
  private text: string = '';
  private charIndex: number = 0;
  private isActive: boolean = false;
  private animationFrame: number | null = null;
  private startTime: number = 0;
  private charDuration: number = 80; // ms per character
  private targetViseme: Viseme = 'sil';
  private onUpdate: (shapes: { jawOpen: number; lipRound: number; lipWidth: number }) => void;

  // Smoothed values
  private currentJawOpen: number = 0;
  private currentLipRound: number = 0;
  private currentLipWidth: number = 1;

  constructor(onUpdate: (shapes: { jawOpen: number; lipRound: number; lipWidth: number }) => void) {
    this.onUpdate = onUpdate;
  }

  start(text: string, speechRate: number = 1) {
    this.text = text.toLowerCase();
    this.charIndex = 0;
    this.isActive = true;
    this.startTime = performance.now();
    this.charDuration = 70 / speechRate; // Adjust timing based on speech rate
    this.targetViseme = 'sil';
    this.animate();
  }

  private animate = () => {
    if (!this.isActive) return;

    const elapsed = performance.now() - this.startTime;
    const expectedCharIndex = Math.floor(elapsed / this.charDuration);

    // Update character index based on elapsed time
    if (expectedCharIndex !== this.charIndex && expectedCharIndex < this.text.length) {
      this.charIndex = expectedCharIndex;
      const char = this.text[this.charIndex];

      // Look ahead for digraphs
      const nextChar = this.text[this.charIndex + 1] || '';
      const digraph = char + nextChar;

      // Check for special combinations
      if (digraph === 'th') {
        this.targetViseme = 'th';
      } else if (digraph === 'ch' || digraph === 'sh') {
        this.targetViseme = 'ch';
      } else {
        this.targetViseme = CHAR_TO_VISEME[char] || 'aa';
      }
    }

    // Smooth interpolation between visemes
    const targetShape = VISEME_SHAPES[this.targetViseme];
    const lerpFactor = 0.25; // Smoothing factor

    this.currentJawOpen += (targetShape.jawOpen - this.currentJawOpen) * lerpFactor;
    this.currentLipRound += (targetShape.lipRound - this.currentLipRound) * lerpFactor;
    this.currentLipWidth += (targetShape.lipWidth - this.currentLipWidth) * lerpFactor;

    // Add micro-movements for natural feel
    const microMovement = Math.sin(elapsed * 0.02) * 0.05;

    this.onUpdate({
      jawOpen: this.currentJawOpen + (this.currentJawOpen > 0.1 ? microMovement : 0),
      lipRound: this.currentLipRound,
      lipWidth: this.currentLipWidth,
    });

    // Check if speech should continue
    if (this.charIndex < this.text.length) {
      this.animationFrame = requestAnimationFrame(this.animate);
    } else {
      // Speech ended, close mouth
      this.fadeOut();
    }
  };

  private fadeOut() {
    const fadeAnimation = () => {
      this.currentJawOpen *= 0.85;
      this.currentLipRound *= 0.85;
      this.currentLipWidth += (1 - this.currentLipWidth) * 0.15;

      this.onUpdate({
        jawOpen: this.currentJawOpen,
        lipRound: this.currentLipRound,
        lipWidth: this.currentLipWidth,
      });

      if (this.currentJawOpen > 0.01) {
        requestAnimationFrame(fadeAnimation);
      } else {
        this.onUpdate({ jawOpen: 0, lipRound: 0, lipWidth: 1 });
      }
    };
    fadeAnimation();
  }

  stop() {
    this.isActive = false;
    if (this.animationFrame) {
      cancelAnimationFrame(this.animationFrame);
      this.animationFrame = null;
    }
    this.fadeOut();
  }

  // Sync with speech boundary events
  syncToWordBoundary(charIndex: number) {
    this.charIndex = Math.min(charIndex, this.text.length - 1);
    this.startTime = performance.now() - (this.charIndex * this.charDuration);
  }

  dispose() {
    this.stop();
  }
}

// Create procedural 3D head with animatable mouth
function createHead(scene: THREE.Scene, colors: { skin: string; eye: string; hair: string }) {
  const head = new THREE.Group();

  // Materials
  const skinMaterial = new THREE.MeshStandardMaterial({
    color: colors.skin,
    roughness: 0.7,
    metalness: 0.1,
  });

  const eyeWhiteMaterial = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.3,
  });

  const irisMaterial = new THREE.MeshStandardMaterial({
    color: colors.eye,
    roughness: 0.2,
  });

  const pupilMaterial = new THREE.MeshStandardMaterial({
    color: 0x000000,
    roughness: 0.1,
  });

  const lipMaterial = new THREE.MeshStandardMaterial({
    color: 0xd4626a, // More pinkish-red for visibility
    roughness: 0.4,
    metalness: 0.1,
  });

  const hairMaterial = new THREE.MeshStandardMaterial({
    color: colors.hair,
    roughness: 0.8,
  });

  const mouthInteriorMaterial = new THREE.MeshStandardMaterial({
    color: 0x330000,
    roughness: 0.9,
  });

  const teethMaterial = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.3,
  });

  const tongueMaterial = new THREE.MeshStandardMaterial({
    color: 0xcc6666,
    roughness: 0.6,
  });

  // Head base
  const headGeometry = new THREE.SphereGeometry(1, 64, 64);
  headGeometry.scale(0.85, 1, 0.9);
  const headMesh = new THREE.Mesh(headGeometry, skinMaterial);
  headMesh.castShadow = true;
  head.add(headMesh);

  // Neck
  const neckGeometry = new THREE.CylinderGeometry(0.35, 0.4, 0.5, 32);
  const neck = new THREE.Mesh(neckGeometry, skinMaterial);
  neck.position.y = -1.1;
  head.add(neck);

  // Nose
  const noseGroup = new THREE.Group();
  const noseBridge = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.35, 0.2), skinMaterial);
  noseBridge.position.set(0, 0.05, 0.8);
  noseGroup.add(noseBridge);

  const noseTip = new THREE.Mesh(new THREE.SphereGeometry(0.1, 16, 16), skinMaterial);
  noseTip.scale.set(1.2, 0.8, 1);
  noseTip.position.set(0, -0.1, 0.9);
  noseGroup.add(noseTip);

  const nostrilGeometry = new THREE.SphereGeometry(0.04, 8, 8);
  const leftNostril = new THREE.Mesh(nostrilGeometry, skinMaterial);
  leftNostril.position.set(-0.08, -0.15, 0.85);
  noseGroup.add(leftNostril);
  const rightNostril = new THREE.Mesh(nostrilGeometry, skinMaterial);
  rightNostril.position.set(0.08, -0.15, 0.85);
  noseGroup.add(rightNostril);
  head.add(noseGroup);

  // Eyes
  const createEye = (x: number) => {
    const eyeGroup = new THREE.Group();

    const socketGeometry = new THREE.SphereGeometry(0.18, 32, 32);
    const socket = new THREE.Mesh(socketGeometry, skinMaterial);
    socket.scale.z = 0.5;
    eyeGroup.add(socket);

    const eyeballGeometry = new THREE.SphereGeometry(0.14, 32, 32);
    const eyeball = new THREE.Mesh(eyeballGeometry, eyeWhiteMaterial);
    eyeball.position.z = 0.05;
    eyeGroup.add(eyeball);

    const irisGeometry = new THREE.CircleGeometry(0.08, 32);
    const iris = new THREE.Mesh(irisGeometry, irisMaterial);
    iris.position.z = 0.18;
    eyeGroup.add(iris);

    const pupilGeometry = new THREE.CircleGeometry(0.04, 32);
    const pupil = new THREE.Mesh(pupilGeometry, pupilMaterial);
    pupil.position.z = 0.185;
    eyeGroup.add(pupil);

    const eyelidGeometry = new THREE.SphereGeometry(0.16, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2);
    const eyelid = new THREE.Mesh(eyelidGeometry, skinMaterial);
    eyelid.rotation.x = Math.PI;
    eyelid.position.z = 0.02;
    eyelid.scale.z = 0.3;
    eyeGroup.add(eyelid);

    eyeGroup.position.set(x, 0.25, 0.65);
    return { group: eyeGroup, iris, pupil, eyelid };
  };

  const leftEye = createEye(-0.3);
  const rightEye = createEye(0.3);
  head.add(leftEye.group);
  head.add(rightEye.group);

  // Eyebrows
  const createEyebrow = (x: number) => {
    const eyebrowGeometry = new THREE.BoxGeometry(0.25, 0.04, 0.08);
    const eyebrow = new THREE.Mesh(eyebrowGeometry, hairMaterial);
    eyebrow.position.set(x, 0.5, 0.7);
    eyebrow.rotation.z = x > 0 ? -0.1 : 0.1;
    return eyebrow;
  };

  const leftEyebrow = createEyebrow(-0.3);
  const rightEyebrow = createEyebrow(0.3);
  head.add(leftEyebrow);
  head.add(rightEyebrow);

  // MOUTH GROUP - Positioned to protrude from face
  const mouthGroup = new THREE.Group();
  mouthGroup.position.set(0, -0.3, 0.75);

  // Jaw (lower face part that moves)
  const jawGroup = new THREE.Group();
  jawGroup.position.y = 0;

  // Mouth opening/cavity (dark interior visible when mouth opens)
  const mouthCavity = new THREE.Mesh(
    new THREE.PlaneGeometry(0.24, 0.15),
    mouthInteriorMaterial
  );
  mouthCavity.position.z = 0.08;
  mouthGroup.add(mouthCavity);

  // Upper lip - prominent, sits on face
  const upperLipGeometry = new THREE.CapsuleGeometry(0.035, 0.2, 8, 16);
  const upperLip = new THREE.Mesh(upperLipGeometry, lipMaterial);
  upperLip.rotation.z = Math.PI / 2;
  upperLip.position.set(0, 0.055, 0.12);
  mouthGroup.add(upperLip);

  // Lower lip - moves with jaw
  const lowerLipGeometry = new THREE.CapsuleGeometry(0.04, 0.18, 8, 16);
  const lowerLip = new THREE.Mesh(lowerLipGeometry, lipMaterial);
  lowerLip.rotation.z = Math.PI / 2;
  lowerLip.position.set(0, -0.055, 0.13);
  jawGroup.add(lowerLip);

  // Mouth interior that scales with opening
  const mouthInterior = new THREE.Mesh(
    new THREE.PlaneGeometry(0.2, 0.1),
    mouthInteriorMaterial
  );
  mouthInterior.position.z = 0.09;
  mouthInterior.scale.y = 0.3;
  mouthGroup.add(mouthInterior);

  // Upper teeth - visible when mouth opens
  const upperTeeth = new THREE.Mesh(
    new THREE.BoxGeometry(0.15, 0.03, 0.02),
    teethMaterial
  );
  upperTeeth.position.set(0, 0.025, 0.1);
  mouthGroup.add(upperTeeth);

  // Lower teeth (move with jaw)
  const lowerTeeth = new THREE.Mesh(
    new THREE.BoxGeometry(0.13, 0.025, 0.02),
    teethMaterial
  );
  lowerTeeth.position.set(0, -0.02, 0.1);
  jawGroup.add(lowerTeeth);

  // Tongue - visible when mouth opens wide
  const tongue = new THREE.Mesh(
    new THREE.SphereGeometry(0.06, 16, 16),
    tongueMaterial
  );
  tongue.scale.set(1.5, 0.4, 1);
  tongue.position.set(0, -0.015, 0.06);
  jawGroup.add(tongue);

  // Lip corners (for width animation)
  const lipCornerGeometry = new THREE.SphereGeometry(0.025, 8, 8);
  const leftLipCorner = new THREE.Mesh(lipCornerGeometry, lipMaterial);
  leftLipCorner.position.set(-0.12, 0, 0.11);
  mouthGroup.add(leftLipCorner);

  const rightLipCorner = new THREE.Mesh(lipCornerGeometry, lipMaterial);
  rightLipCorner.position.set(0.12, 0, 0.11);
  mouthGroup.add(rightLipCorner);

  mouthGroup.add(jawGroup);
  head.add(mouthGroup);

  // Chin - gives structure below the mouth
  const chinGeometry = new THREE.SphereGeometry(0.18, 16, 16);
  const chin = new THREE.Mesh(chinGeometry, skinMaterial);
  chin.position.set(0, -0.55, 0.65);
  chin.scale.set(1.2, 0.8, 0.9);
  head.add(chin);

  // Philtrum (groove above upper lip)
  const philtrumGeometry = new THREE.BoxGeometry(0.04, 0.12, 0.04);
  const philtrum = new THREE.Mesh(philtrumGeometry, skinMaterial);
  philtrum.position.set(0, -0.15, 0.85);
  head.add(philtrum);

  // Ears
  const createEar = (x: number) => {
    const earGroup = new THREE.Group();
    const earGeometry = new THREE.SphereGeometry(0.12, 16, 16);
    const ear = new THREE.Mesh(earGeometry, skinMaterial);
    ear.scale.set(0.4, 1, 0.8);
    earGroup.add(ear);
    const innerEarGeometry = new THREE.SphereGeometry(0.06, 16, 16);
    const innerEar = new THREE.Mesh(innerEarGeometry, skinMaterial);
    innerEar.position.z = 0.02;
    earGroup.add(innerEar);
    earGroup.position.set(x * 0.85, 0.1, 0);
    earGroup.rotation.y = x > 0 ? -0.3 : 0.3;
    return earGroup;
  };

  head.add(createEar(-1));
  head.add(createEar(1));

  // Hair
  const hairGroup = new THREE.Group();
  const mainHairGeometry = new THREE.SphereGeometry(1.05, 32, 32, 0, Math.PI * 2, 0, Math.PI / 2);
  const mainHair = new THREE.Mesh(mainHairGeometry, hairMaterial);
  mainHair.position.y = 0.1;
  mainHair.scale.set(0.88, 0.85, 0.92);
  hairGroup.add(mainHair);

  const sideHairGeometry = new THREE.SphereGeometry(0.3, 16, 16);
  const leftSideHair = new THREE.Mesh(sideHairGeometry, hairMaterial);
  leftSideHair.position.set(-0.75, 0.3, 0);
  leftSideHair.scale.set(0.5, 1.2, 0.8);
  hairGroup.add(leftSideHair);

  const rightSideHair = new THREE.Mesh(sideHairGeometry, hairMaterial);
  rightSideHair.position.set(0.75, 0.3, 0);
  rightSideHair.scale.set(0.5, 1.2, 0.8);
  hairGroup.add(rightSideHair);
  head.add(hairGroup);

  // Cheeks
  const cheekGeometry = new THREE.SphereGeometry(0.15, 16, 16);
  const cheekMaterial = new THREE.MeshStandardMaterial({
    color: 0xffaaaa,
    roughness: 0.8,
    transparent: true,
    opacity: 0.3,
  });

  const leftCheek = new THREE.Mesh(cheekGeometry, cheekMaterial);
  leftCheek.position.set(-0.45, -0.05, 0.6);
  leftCheek.scale.set(1, 0.7, 0.5);
  head.add(leftCheek);

  const rightCheek = new THREE.Mesh(cheekGeometry, cheekMaterial);
  rightCheek.position.set(0.45, -0.05, 0.6);
  rightCheek.scale.set(1, 0.7, 0.5);
  head.add(rightCheek);

  head.position.y = 0.5;
  scene.add(head);

  return {
    head,
    mouthGroup,
    jawGroup,
    upperLip,
    lowerLip,
    mouthInterior,
    mouthCavity,
    upperTeeth,
    lowerTeeth,
    tongue,
    leftLipCorner,
    rightLipCorner,
    leftEye,
    rightEye,
    leftEyebrow,
    rightEyebrow,
  };
}

const ThreeJSTalkingHead = ({
  className,
  skinColor = '#e8beac',
  eyeColor = '#4a3728',
  hairColor = '#2c1810',
  onReady,
}: ThreeJSTalkingHeadProps) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
  const frameIdRef = useRef<number>(0);
  const lipSyncRef = useRef<LipSyncEngine | null>(null);
  const headPartsRef = useRef<ReturnType<typeof createHead> | null>(null);
  const clockRef = useRef(new THREE.Clock());

  // Mouth shape state
  const mouthShapeRef = useRef({ jawOpen: 0, lipRound: 0, lipWidth: 1 });

  const [isReady, setIsReady] = useState(false);

  useEffect(() => {
    if (!containerRef.current) return;

    const container = containerRef.current;
    let disposed = false;

    // Scene
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x1a1a2e);

    // Camera
    const camera = new THREE.PerspectiveCamera(40, 1, 0.1, 100);
    camera.position.set(0, 0.5, 3.5);
    camera.lookAt(0, 0.3, 0);

    // Renderer
    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    container.appendChild(renderer.domElement);
    rendererRef.current = renderer;

    // Lighting
    const ambientLight = new THREE.AmbientLight(0xffffff, 0.6);
    scene.add(ambientLight);

    const keyLight = new THREE.DirectionalLight(0xffffff, 1);
    keyLight.position.set(2, 3, 4);
    keyLight.castShadow = true;
    scene.add(keyLight);

    const fillLight = new THREE.DirectionalLight(0x88aaff, 0.4);
    fillLight.position.set(-2, 1, 2);
    scene.add(fillLight);

    const rimLight = new THREE.DirectionalLight(0xffffff, 0.3);
    rimLight.position.set(0, 2, -2);
    scene.add(rimLight);

    // Create head
    const headParts = createHead(scene, { skin: skinColor, eye: eyeColor, hair: hairColor });
    headPartsRef.current = headParts;

    // Lip sync engine
    lipSyncRef.current = new LipSyncEngine((shapes) => {
      mouthShapeRef.current = shapes;
    });

    // Resize handler
    const handleResize = () => {
      if (!container || disposed) return;
      const width = container.clientWidth;
      const height = container.clientHeight;
      if (width === 0 || height === 0) return;
      camera.aspect = width / height;
      camera.updateProjectionMatrix();
      renderer.setSize(width, height);
    };

    // Animation loop
    const animate = () => {
      if (disposed) return;
      frameIdRef.current = requestAnimationFrame(animate);

      const elapsed = clockRef.current.getElapsedTime();
      const { jawOpen, lipRound, lipWidth } = mouthShapeRef.current;

      if (headParts) {
        // === MOUTH ANIMATION (LIP SYNC) ===

        // Jaw movement - lower lip, lower teeth, tongue move down
        const jawY = -jawOpen * 0.1;
        headParts.jawGroup.position.y = jawY;

        // Upper lip slight movement when speaking
        headParts.upperLip.position.y = 0.055 + jawOpen * 0.015;

        // Mouth interior and cavity scale with jaw opening
        headParts.mouthInterior.scale.y = 0.3 + jawOpen * 2.5;
        headParts.mouthCavity.scale.y = 0.4 + jawOpen * 2;

        // Lip rounding (for "oh", "oo" sounds) - affects lip thickness
        const lipRoundScale = 1 + lipRound * 0.4;
        headParts.upperLip.scale.y = lipRoundScale;
        headParts.lowerLip.scale.y = lipRoundScale;

        // Lip width (for "ee" sounds - wider, for "oo" - narrower)
        const widthScale = 0.85 + lipWidth * 0.15;
        headParts.upperLip.scale.x = widthScale;
        headParts.lowerLip.scale.x = widthScale;
        headParts.leftLipCorner.position.x = -0.12 * lipWidth;
        headParts.rightLipCorner.position.x = 0.12 * lipWidth;

        // Tongue position based on jaw
        headParts.tongue.position.y = -0.015 + jawY * 0.6;
        headParts.tongue.scale.y = 0.4 + jawOpen * 0.3;

        // === HEAD MOVEMENT ===

        // Subtle movement when speaking
        if (jawOpen > 0.1) {
          headParts.head.rotation.x = Math.sin(elapsed * 3) * 0.015 * jawOpen;
          headParts.head.rotation.y += Math.sin(elapsed * 2) * 0.002 * jawOpen;
        }

        // Idle sway
        headParts.head.rotation.y += Math.sin(elapsed * 0.5) * 0.0005;
        headParts.head.position.y = 0.5 + Math.sin(elapsed * 0.8) * 0.008;

        // === EYE ANIMATION ===

        // Blinking
        const blinkCycle = elapsed % 4;
        const blinkAmount = blinkCycle > 3.85 ? Math.sin((blinkCycle - 3.85) * Math.PI / 0.15) : 0;
        headParts.leftEye.eyelid.scale.y = 0.3 + blinkAmount * 0.7;
        headParts.rightEye.eyelid.scale.y = 0.3 + blinkAmount * 0.7;

        // Eye movement
        const lookX = Math.sin(elapsed * 0.7) * 0.015;
        const lookY = Math.sin(elapsed * 0.5) * 0.01;
        headParts.leftEye.iris.position.x = lookX;
        headParts.leftEye.iris.position.y = lookY;
        headParts.leftEye.pupil.position.x = lookX;
        headParts.leftEye.pupil.position.y = lookY;
        headParts.rightEye.iris.position.x = lookX;
        headParts.rightEye.iris.position.y = lookY;
        headParts.rightEye.pupil.position.x = lookX;
        headParts.rightEye.pupil.position.y = lookY;

        // Eyebrow movement when speaking
        const browRaise = jawOpen * 0.02;
        headParts.leftEyebrow.position.y = 0.5 + browRaise;
        headParts.rightEyebrow.position.y = 0.5 + browRaise;
      }

      renderer.render(scene, camera);
    };

    handleResize();
    animate();
    window.addEventListener('resize', handleResize);

    setIsReady(true);
    onReady?.();

    // Expose methods
    (container as any).startSpeaking = (text: string, rate: number = 1) => {
      lipSyncRef.current?.start(text, rate);
    };

    (container as any).stopSpeaking = () => {
      lipSyncRef.current?.stop();
    };

    (container as any).syncToBoundary = (charIndex: number) => {
      lipSyncRef.current?.syncToWordBoundary(charIndex);
    };

    return () => {
      disposed = true;
      window.removeEventListener('resize', handleResize);
      cancelAnimationFrame(frameIdRef.current);
      lipSyncRef.current?.dispose();

      scene.traverse((object) => {
        if ((object as THREE.Mesh).isMesh) {
          const mesh = object as THREE.Mesh;
          mesh.geometry?.dispose();
          if (Array.isArray(mesh.material)) {
            mesh.material.forEach((m) => m.dispose());
          } else {
            (mesh.material as THREE.Material)?.dispose();
          }
        }
      });

      renderer.dispose();
      if (container.contains(renderer.domElement)) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [skinColor, eyeColor, hairColor, onReady]);

  return (
    <div ref={containerRef} className={`relative w-full h-full ${className || ''}`}>
      {!isReady && (
        <div className="absolute inset-0 flex items-center justify-center bg-slate-900/80">
          <div className="flex flex-col items-center gap-3">
            <div className="w-10 h-10 border-2 border-cyan-400 border-t-transparent rounded-full animate-spin" />
            <span className="text-xs text-cyan-300 font-medium">Loading...</span>
          </div>
        </div>
      )}
    </div>
  );
};

export default ThreeJSTalkingHead;
