import { useEffect, useRef, useState } from 'react';

interface WebGLTalkingHeadProps {
  speaking: boolean;
  mode: 'topic' | 'eli5' | null;
  className?: string;
}

const vertexShaderSource = `
attribute vec2 a_position;
varying vec2 v_uv;

void main() {
  v_uv = a_position * 0.5 + 0.5;
  gl_Position = vec4(a_position, 0.0, 1.0);
}
`;

const fragmentShaderSource = `
precision highp float;

varying vec2 v_uv;
uniform vec2 u_resolution;
uniform float u_time;
uniform float u_mouth;
uniform float u_mode;
uniform float u_speaking;

mat2 rotate2d(float angle) {
  float c = cos(angle);
  float s = sin(angle);
  return mat2(c, -s, s, c);
}

float ellipseSdf(vec2 point, vec2 center, vec2 radius) {
  vec2 scaled = (point - center) / radius;
  return length(scaled);
}

void main() {
  vec2 point = (v_uv - 0.5) * 2.0;
  point.x *= u_resolution.x / u_resolution.y;

  float vignette = smoothstep(1.5, 0.1, length(point));
  vec3 bgTop = vec3(0.79, 0.93, 0.98);
  vec3 bgBottom = vec3(0.78, 0.82, 0.98);
  vec3 color = mix(bgBottom, bgTop, v_uv.y) * (0.82 + 0.18 * vignette);

  float halo = exp(-3.8 * length(point));
  color += vec3(0.07, 0.16, 0.30) * halo;

  vec2 facePoint = point * 0.94;
  facePoint.y += 0.03 * sin(u_time * 1.2);
  float yaw = 0.22 * sin(u_time * 0.72);
  facePoint.x += 0.10 * sin(u_time * 0.72);
  float faceRadius = 0.92;
  float radius = length(facePoint);

  if (radius < faceRadius) {
    float z = sqrt(max(0.0, faceRadius * faceRadius - radius * radius));
    vec3 normal = normalize(vec3(facePoint, z));
    vec2 xz = rotate2d(yaw) * normal.xz;
    normal = normalize(vec3(xz.x, normal.y, xz.y));

    vec3 lightDirection = normalize(vec3(-0.35, 0.45, 0.8));
    float diffuse = max(dot(normal, lightDirection), 0.0);
    float rim = pow(1.0 - max(normal.z, 0.0), 2.0);

    vec3 skinA = vec3(0.96, 0.84, 0.72);
    vec3 skinB = vec3(0.87, 0.70, 0.60);
    vec3 skinColor = mix(skinA, skinB, facePoint.y + 0.4);
    color = skinColor * (0.45 + 0.75 * diffuse) + vec3(0.08, 0.12, 0.20) * rim * 0.5;

    float hair = ellipseSdf(facePoint, vec2(0.0, 0.52), vec2(0.92, 0.55));
    if (hair < 1.0) {
      float hairBlend = smoothstep(0.15, 0.65, facePoint.y + 0.42);
      color = mix(vec3(0.13, 0.16, 0.22), color, hairBlend);
    }

    float blinkPulse = smoothstep(0.92, 1.0, sin(u_time * 2.2) * 0.5 + 0.5);
    float eyeHeight = mix(0.075, 0.012, blinkPulse);
    vec2 eyeOffset = vec2(0.28, 0.16 + 0.02 * sin(u_time * 1.5));

    float leftEye = ellipseSdf(facePoint, vec2(-eyeOffset.x + 0.03 * yaw, eyeOffset.y), vec2(0.095, eyeHeight));
    float rightEye = ellipseSdf(facePoint, vec2(eyeOffset.x + 0.03 * yaw, eyeOffset.y), vec2(0.095, eyeHeight));
    if (leftEye < 1.0 || rightEye < 1.0) {
      color = mix(color, vec3(0.06, 0.08, 0.12), 0.95);
    }

    float browLift = mix(0.0, 0.03, u_mode);
    float leftBrow = ellipseSdf(facePoint, vec2(-eyeOffset.x + 0.01, eyeOffset.y + 0.12 + browLift), vec2(0.14, 0.03));
    float rightBrow = ellipseSdf(facePoint, vec2(eyeOffset.x - 0.01, eyeOffset.y + 0.12 + browLift), vec2(0.14, 0.03));
    if (leftBrow < 1.0 || rightBrow < 1.0) {
      color = mix(color, vec3(0.09, 0.10, 0.13), 0.8);
    }

    float nose = ellipseSdf(facePoint, vec2(0.0, 0.0), vec2(0.05, 0.12));
    if (nose < 1.0) {
      color *= 0.94;
    }

    float mouthHeight = mix(0.02, 0.16, u_mouth);
    float mouth = ellipseSdf(facePoint, vec2(0.0, -0.28), vec2(0.24, mouthHeight));
    if (mouth < 1.0) {
      vec3 mouthQuiet = vec3(0.30, 0.06, 0.12);
      vec3 mouthActive = vec3(0.64, 0.1, 0.2);
      vec3 mouthColor = mix(mouthQuiet, mouthActive, clamp(u_speaking, 0.0, 1.0));
      color = mix(color, mouthColor, 0.88);
    }

    float cheek =
      exp(-22.0 * pow(length(facePoint - vec2(0.33, -0.05)), 2.0)) +
      exp(-22.0 * pow(length(facePoint - vec2(-0.33, -0.05)), 2.0));
    color += vec3(0.08, 0.02, 0.03) * cheek * 0.25;
  }

  float edgeGlow = smoothstep(1.28, 0.72, length(point));
  color += vec3(0.02, 0.06, 0.10) * edgeGlow * 0.25;

  gl_FragColor = vec4(color, 1.0);
}
`;

const createShader = (gl: WebGLRenderingContext, type: number, source: string) => {
  const shader = gl.createShader(type);
  if (!shader) {
    return null;
  }

  gl.shaderSource(shader, source);
  gl.compileShader(shader);

  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    gl.deleteShader(shader);
    return null;
  }

  return shader;
};

const createProgram = (gl: WebGLRenderingContext, vertexSource: string, fragmentSource: string) => {
  const vertexShader = createShader(gl, gl.VERTEX_SHADER, vertexSource);
  const fragmentShader = createShader(gl, gl.FRAGMENT_SHADER, fragmentSource);
  if (!vertexShader || !fragmentShader) return null;

  const program = gl.createProgram();
  if (!program) return null;

  gl.attachShader(program, vertexShader);
  gl.attachShader(program, fragmentShader);
  gl.linkProgram(program);

  gl.deleteShader(vertexShader);
  gl.deleteShader(fragmentShader);

  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    gl.deleteProgram(program);
    return null;
  }

  return program;
};

const WebGLTalkingHead = ({ speaking, mode, className }: WebGLTalkingHeadProps) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const speakingRef = useRef(speaking);
  const modeRef = useRef(mode);
  const [supported, setSupported] = useState(true);

  useEffect(() => {
    speakingRef.current = speaking;
  }, [speaking]);

  useEffect(() => {
    modeRef.current = mode;
  }, [mode]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const gl = canvas.getContext('webgl', { alpha: true, antialias: true });
    if (!gl) {
      setSupported(false);
      return;
    }

    const program = createProgram(gl, vertexShaderSource, fragmentShaderSource);
    if (!program) {
      setSupported(false);
      return;
    }

    const positionAttribute = gl.getAttribLocation(program, 'a_position');
    const resolutionUniform = gl.getUniformLocation(program, 'u_resolution');
    const timeUniform = gl.getUniformLocation(program, 'u_time');
    const mouthUniform = gl.getUniformLocation(program, 'u_mouth');
    const modeUniform = gl.getUniformLocation(program, 'u_mode');
    const speakingUniform = gl.getUniformLocation(program, 'u_speaking');

    if (
      positionAttribute < 0 ||
      !resolutionUniform ||
      !timeUniform ||
      !mouthUniform ||
      !modeUniform ||
      !speakingUniform
    ) {
      setSupported(false);
      gl.deleteProgram(program);
      return;
    }

    const positionBuffer = gl.createBuffer();
    if (!positionBuffer) {
      setSupported(false);
      gl.deleteProgram(program);
      return;
    }

    gl.bindBuffer(gl.ARRAY_BUFFER, positionBuffer);
    gl.bufferData(
      gl.ARRAY_BUFFER,
      new Float32Array([
        -1, -1,
        1, -1,
        -1, 1,
        1, 1,
      ]),
      gl.STATIC_DRAW,
    );

    gl.useProgram(program);
    gl.enableVertexAttribArray(positionAttribute);
    gl.vertexAttribPointer(positionAttribute, 2, gl.FLOAT, false, 0, 0);

    let animationFrame = 0;
    const start = performance.now();

    const resizeCanvas = () => {
      const rect = canvas.getBoundingClientRect();
      const devicePixelRatio = Math.min(window.devicePixelRatio || 1, 2);
      const width = Math.max(1, Math.floor(rect.width * devicePixelRatio));
      const height = Math.max(1, Math.floor(rect.height * devicePixelRatio));

      if (canvas.width !== width || canvas.height !== height) {
        canvas.width = width;
        canvas.height = height;
      }

      gl.viewport(0, 0, canvas.width, canvas.height);
    };

    const render = (now: number) => {
      resizeCanvas();

      const elapsed = (now - start) / 1000;
      const speakingNow = speakingRef.current;
      const mouthOpen = speakingNow
        ? 0.35 + 0.25 * (0.5 + 0.5 * Math.sin(elapsed * 18))
        : 0.03;
      const modeValue = modeRef.current === 'eli5' ? 1 : 0;

      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.uniform2f(resolutionUniform, canvas.width, canvas.height);
      gl.uniform1f(timeUniform, elapsed);
      gl.uniform1f(mouthUniform, mouthOpen);
      gl.uniform1f(modeUniform, modeValue);
      gl.uniform1f(speakingUniform, speakingNow ? 1 : 0);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);

      animationFrame = window.requestAnimationFrame(render);
    };

    animationFrame = window.requestAnimationFrame(render);

    const handleResize = () => resizeCanvas();
    window.addEventListener('resize', handleResize);

    return () => {
      window.removeEventListener('resize', handleResize);
      window.cancelAnimationFrame(animationFrame);
      gl.deleteBuffer(positionBuffer);
      gl.deleteProgram(program);
    };
  }, []);

  if (!supported) {
    return (
      <div className={`relative overflow-hidden rounded-full bg-slate-200 ${className || ''}`}>
        <div className="absolute inset-0 bg-gradient-to-br from-cyan-200 to-indigo-300 animate-pulse" />
      </div>
    );
  }

  return <canvas ref={canvasRef} className={className} />;
};

export default WebGLTalkingHead;
