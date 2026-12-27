import { BOARD_QUIVER, getBoardSpec } from './boardQuiver.js';

/**
 * Night Glass — SURF VR Settings:
 * - 4 moonlit twilight outer-bay rolling swell presets (1.8m -> 4.8m)
 * - Right-Hander default across a massive 280m moonlit glide wall
 * - Independent Sound & Twilight Nocturne Soundtrack toggles
 */
export const WAVE_PRESETS = [
  { name: 'Moonlit Glide (1.8m)', scale: 0.70, steepness: 0.96 },
  { name: 'Night Glass (2.6m)', scale: 1.00, steepness: 1.04 },
  { name: 'Full Moon Swell (3.6m)', scale: 1.38, steepness: 1.12 },
  { name: 'Midnight Roller (4.8m)', scale: 1.84, steepness: 1.18 },
];

export class GameSettings {
  constructor() {
    this.wavePresetIndex = 1; // Night Glass (2.6m) default
    this.breakDirection = 1.0; // +1 = Right-Hander
    this.carveSensitivity = 1.0;
    this.horizonTiltFactor = 0.0;
    this.soundEnabled = true;
    this.songEnabled = true;
    this.songTitle = 'Night Glass';

    this.rideState = 'OUT BACK';
    this.boardSpeedMps = 0.0;
    this.topSpeedMps = 0.0;
    this.currentRideTime = 0.0;
    this.bestRideTime = 0.0;
    this.currentRideDistance = 0.0;
    this.bestRideDistance = 0.0;
    this.wavesCaught = 0;
    this.nextWaveEta = 0.0;
    this.isVrActive = false;

    this.defaultBoardId = 'glider-106';
    this.selectedBoardId = this.defaultBoardId;
    this._listeners = [];
  }

  onChange(fn) {
    this._listeners.push(fn);
  }

  _emit() {
    for (const fn of this._listeners) fn(this);
  }

  getWavePreset() {
    return WAVE_PRESETS[this.wavePresetIndex] || WAVE_PRESETS[1];
  }

  getWavePresetName() {
    return this.getWavePreset().name;
  }

  getWaveHeightScale() {
    return this.getWavePreset().scale;
  }

  getWaveSteepness() {
    return this.getWavePreset().steepness;
  }

  cycleWavePreset() {
    this.wavePresetIndex = (this.wavePresetIndex + 1) % WAVE_PRESETS.length;
    this._emit();
  }

  toggleBreakDirection() {
    this.breakDirection = -this.breakDirection;
    this._emit();
  }

  cycleCarveSensitivity() {
    const levels = [0.75, 1.0, 1.25, 1.5];
    const idx = levels.findIndex((v) => Math.abs(v - this.carveSensitivity) < 0.05);
    this.carveSensitivity = levels[(idx + 1) % levels.length];
    this._emit();
  }

  cycleHorizonTilt() {
    const levels = [0.0, 0.25, 0.5];
    const idx = levels.findIndex((v) => Math.abs(v - this.horizonTiltFactor) < 0.05);
    this.horizonTiltFactor = levels[(idx + 1) % levels.length];
    this._emit();
  }

  toggleSound() {
    this.soundEnabled = !this.soundEnabled;
    this._emit();
  }

  toggleSong() {
    this.songEnabled = !this.songEnabled;
    this._emit();
  }

  recordRideFinished() {
    if (this.currentRideTime > this.bestRideTime) {
      this.bestRideTime = this.currentRideTime;
    }
    if (this.currentRideDistance > this.bestRideDistance) {
      this.bestRideDistance = this.currentRideDistance;
    }
    this.currentRideTime = 0.0;
    this.currentRideDistance = 0.0;
  }

  getBoardSpec() {
    return getBoardSpec(this.selectedBoardId || this.defaultBoardId);
  }

  setBoardById(boardId) {
    if (!boardId || boardId === this.selectedBoardId) return;
    this.selectedBoardId = boardId;
    this._emit();
  }

  cycleBoard(dir = 1) {
    const idx = BOARD_QUIVER.findIndex((b) => b.id === this.selectedBoardId);
    const next = ((idx + dir) % BOARD_QUIVER.length + BOARD_QUIVER.length) % BOARD_QUIVER.length;
    this.selectedBoardId = BOARD_QUIVER[next].id;
    this._emit();
  }
}
