import assert from 'node:assert/strict';
import { GameSettings } from '../src/gameSettings.js';
import { WaveField } from '../src/waveField.js';
import { SupBoard } from '../src/supBoard.js';

function testMoonlitOuterBayRoller() {
  const settings = new GameSettings();
  assert.equal(settings.breakDirection, 1.0, 'Expected Right-Hander default (breakDirection = 1.0)');
  const wf = new WaveField(settings);
  assert.equal(wf.zFadeOut, 280.0, 'Expected 280m deep outer-bay moonlit roller (zFadeOut = 280.0)');

  const pts0 = wf.getActivePeelPoints(14.0);
  const pts1 = wf.getActivePeelPoints(16.0);
  assert.ok(pts0.length > 0 && pts1.length > 0, 'Expected active moonlit swell peel points');

  const dx = pts1[0].x - pts0[0].x;
  const dz = pts1[0].z - pts0[0].z;
  assert.ok(dz > 10.0, `Expected steady outer-bay swell advance (got dz=${dz.toFixed(2)})`);
  assert.ok(dx < -10.0, `Expected Right-Hander peel moving toward -X (got dx=${dx.toFixed(2)})`);

  const shelfDepth = wf.sampleReefDepth(20.0, 20.0);
  const outerDepth = wf.sampleReefDepth(-50.0, -35.0);
  assert.ok(shelfDepth < 4.0, `Expected outer bay shelf < 4.0m (got ${shelfDepth.toFixed(2)}m)`);
  assert.ok(outerDepth > 13.0, `Expected deep outer ocean > 13m (got ${outerDepth.toFixed(2)}m)`);
  console.log(`PASS 1: 280m moonlit roller & bay bathymetry (dx=${dx.toFixed(2)}m, dz=${dz.toFixed(2)}m, shelf=${shelfDepth.toFixed(2)}m vs deep=${outerDepth.toFixed(2)}m)`);
}

function testCleanMoonlitFace() {
  const settings = new GameSettings();
  const wf = new WaveField(settings);
  const pts = wf.getActivePeelPoints(15.0);
  assert.ok(pts.length > 0);
  const p = pts[0];
  const sample = wf.evaluateRaw(p.x - 10.0, p.z + 4.0, 15.0);
  assert.ok(sample.foam < 0.14, `Expected mirror-glass moonlit face foam < 0.14 (got ${sample.foam.toFixed(3)})`);
  assert.ok(sample.faceEnergy > 0.30, `Expected strong rolling face energy > 0.30 (got ${sample.faceEnergy.toFixed(3)})`);
  console.log(`PASS 2: Mirror-glass moonlit face (foam=${sample.foam.toFixed(3)}, energy=${sample.faceEnergy.toFixed(2)})`);
}

function testGliderEarlyDropInAndLongRide() {
  const settings = new GameSettings();
  const wf = new WaveField(settings);
  const board = new SupBoard(wf, null, settings);
  assert.ok(board.boardLength >= 3.15, `Expected 10'6" Glider length >= 3.15m (got ${board.boardLength})`);

  let maxSpeed = 0;
  const startPos = board.position.clone();
  for (let i = 0; i < 650; i++) {
    wf.step(1 / 60);
    board.step(1 / 60);
    maxSpeed = Math.max(maxSpeed, board.velocity.length());
  }
  const travel = board.position.distanceTo(startPos);
  assert.ok(maxSpeed > 7.5, `Expected effortless 10'6" Glider speed > 7.5 m/s (got ${maxSpeed.toFixed(2)})`);
  assert.ok(travel > 28.0, `Expected long moonlit glider travel > 28m (got ${travel.toFixed(2)}m)`);
  console.log(`PASS 3: 10'6" Glider early drop-in & long ride (maxSpeed=${maxSpeed.toFixed(2)} m/s, travel=${travel.toFixed(2)}m)`);
}

function testGliderPumpBoost() {
  function runCase(pumpWave) {
    const settings = new GameSettings();
    const wf = new WaveField(settings);
    const board = new SupBoard(wf, null, settings);
    let maxPump = 0;
    let peakSpeed = 0;
    for (let i = 0; i < 520; i++) {
      wf.step(1 / 60);
      if (pumpWave && !board.isWaitingOutBack) {
        board.armCarveInput = Math.sin(i * 0.14) * 0.65;
      } else {
        board.armCarveInput = 0.0;
      }
      board.step(1 / 60);
      maxPump = Math.max(maxPump, board.pumpBoost);
      peakSpeed = Math.max(peakSpeed, board.velocity.length());
    }
    return { maxPump, peakSpeed };
  }

  const straight = runCase(false);
  const pumped = runCase(true);
  assert.ok(pumped.maxPump > 0.35, `Expected glider arc pumping to build pumpBoost > 0.35 (got ${pumped.maxPump.toFixed(2)})`);
  assert.ok(pumped.peakSpeed > straight.peakSpeed + 0.35, `Expected pumped speed (${pumped.peakSpeed.toFixed(2)}) > straight (${straight.peakSpeed.toFixed(2)})`);
  console.log(`PASS 4: 10'6" Glider rail-to-rail flow (pump=${pumped.maxPump.toFixed(2)}, straight=${straight.peakSpeed.toFixed(2)} m/s -> pumped=${pumped.peakSpeed.toFixed(2)} m/s)`);
}

function testTriggerStallAndTrim() {
  function runWithTriggers(stall, trim) {
    const settings = new GameSettings();
    const wf = new WaveField(settings);
    const board = new SupBoard(wf, null, settings);
    let activeFrames = 0;
    let sumSpeed = 0;
    let samples = 0;
    for (let i = 0; i < 480; i++) {
      wf.step(1 / 60);
      if (!board.isWaitingOutBack) {
        activeFrames++;
        board.stallInput = stall;
        board.trimInput = trim;
      }
      board.step(1 / 60);
      if (activeFrames >= 30 && activeFrames <= 150) {
        sumSpeed += board.velocity.length();
        samples++;
      }
    }
    return samples > 0 ? sumSpeed / samples : 0;
  }

  const vStall = runWithTriggers(0.95, 0.0);
  const vNeutral = runWithTriggers(0.0, 0.0);
  const vTrim = runWithTriggers(0.0, 0.95);
  assert.ok(vStall < vNeutral - 0.8, `Expected stall (${vStall.toFixed(2)}) slower than neutral (${vNeutral.toFixed(2)})`);
  assert.ok(vTrim > vNeutral + 0.25, `Expected trim (${vTrim.toFixed(2)}) faster than neutral (${vNeutral.toFixed(2)})`);
  console.log(`PASS 5: Trigger stall/trim (stall=${vStall.toFixed(2)}, neutral=${vNeutral.toFixed(2)}, trim=${vTrim.toFixed(2)} m/s)`);
}

function testWavePresetScaling() {
  const settings = new GameSettings();
  const wf = new WaveField(settings);

  settings.wavePresetIndex = 0; // Moonlit Glide (1.8m)
  const pts0 = wf.getActivePeelPoints(15.0);
  const hSmall = wf.sampleHeight(pts0[0].x - 5.0, pts0[0].z, 15.0);

  settings.wavePresetIndex = 3; // Midnight Roller (4.8m)
  const pts3 = wf.getActivePeelPoints(15.0);
  const hMax = wf.sampleHeight(pts3[0].x - 5.0, pts3[0].z, 15.0);

  assert.ok(hMax > hSmall * 2.0, `Expected Midnight Roller (${hMax.toFixed(2)}m) >> Moonlit Glide (${hSmall.toFixed(2)}m)`);
  console.log(`PASS 6: Preset scaling (Moonlit Glide=${hSmall.toFixed(2)}m -> Midnight Roller=${hMax.toFixed(2)}m)`);
}

testMoonlitOuterBayRoller();
testCleanMoonlitFace();
testGliderEarlyDropInAndLongRide();
testGliderPumpBoost();
testTriggerStallAndTrim();
testWavePresetScaling();
console.log('ALL NIGHT GLASS TESTS PASSED');
