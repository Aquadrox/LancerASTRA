// Exclude startup and long pauses. Give the GPU headroom before raising detail.
export class AdaptiveResolution {
  scale = 1;
  private elapsed = 0;
  private count = 0;
  private fast = 0;
  sample(seconds: number) {
    if (seconds <= 0 || seconds > 0.5) return false;
    this.elapsed += seconds;
    this.count++;
    if (this.elapsed < 1.6 || this.count < 8) return false;
    const frame = this.elapsed / this.count;
    this.count = this.elapsed = 0;
    const before = this.scale;
    this.fast = frame < 0.018 ? this.fast + 1 : 0;
    if (frame > 0.025)
      this.scale = Math.max(0.6, this.scale - (frame > 0.04 ? 0.2 : 0.1));
    else if (this.fast >= 3) {
      this.scale = Math.min(1, this.scale + 0.1);
      this.fast = 0;
    }
    this.scale = Math.round(this.scale * 10) / 10;
    return before !== this.scale;
  }
}
