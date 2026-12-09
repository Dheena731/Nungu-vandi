import type * as THREE from 'three';

export class FrameMeter {
  private intervals: number[] = [];
  private work: number[] = [];
  private previous = NaN;
  sample(timestamp: number, workMilliseconds: number) {
    const delta = timestamp - this.previous; this.previous = timestamp;
    if (!Number.isFinite(delta) || delta <= 0 || delta > 1000) { this.intervals = []; this.work = []; return; }
    if (!Number.isFinite(workMilliseconds) || workMilliseconds < 0) return;
    this.intervals.push(delta); this.work.push(workMilliseconds);
    if (this.intervals.length > 180) { this.intervals.shift(); this.work.shift(); }
  }
  get report() {
    const sorted = [...this.intervals].sort((a, b) => a - b), count = sorted.length;
    return { samples: count, fps: count ? 1000 * count / this.intervals.reduce((a, b) => a + b, 0) : 0,
      frameP95: sorted[Math.max(0, Math.ceil(count * .95) - 1)] ?? 0,
      cpuWork: count ? this.work.reduce((a, b) => a + b, 0) / count : 0 };
  }
}

/** Explicit local review mode; no telemetry and no panel in the normal game. */
export function createPerformanceReport(renderer: THREE.WebGLRenderer) {
  if (!new URLSearchParams(location.search).has('review')) return { sample(_time: number, _work: number) {}, dispose() {} };
  const meter = new FrameMeter(), output = document.createElement('output');
  output.setAttribute('aria-label', 'Runtime measurements'); output.className = 'performance-report'; document.body.append(output);
  let lastPaint = 0;
  return {
    sample(time: number, work: number) {
      meter.sample(time, work); if (time - lastPaint < 500) return; lastPaint = time;
      const stats = meter.report, info = renderer.info;
      output.textContent = `${stats.samples} frames · ${stats.fps.toFixed(1)} FPS · p95 ${stats.frameP95.toFixed(1)} ms\nJS frame work ${stats.cpuWork.toFixed(2)} ms (excludes GPU time)\n${info.render.calls} draws · ${info.render.triangles.toLocaleString()} triangles\n${info.memory.geometries} geometries · ${info.memory.textures} textures\n${innerWidth} × ${innerHeight} · DPR ${renderer.getPixelRatio().toFixed(2)}`;
    },
    dispose() { output.remove(); },
  };
}
