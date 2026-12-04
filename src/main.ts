// Driftwing GP: boot, title, race loop and the screens around it. The Game class only
// wires systems together; physics, AI, rendering and UI live in their own modules.

import './ui/style.css';
import * as THREE from 'three';
import { installShaderChunks } from './render/shaderChunks';
import { SaveStore, defaultCarSetup, type CarSetup, type EventRecord, type QualityName, type Settings } from './core/save';
import { Input, type DriveInput } from './core/input';
import { Track } from './world/track';
import { ROUTES } from './world/routes';
import { World } from './game/world';
import { PostFX } from './render/post';
import { PRESETS, guessFromGpu, pickFromBenchmark, DynamicResolution, type QualityPreset } from './render/quality';
import { CameraRig, CAMERA_NAMES } from './game/camera';
import { CarView } from './game/carView';
import { GhostCar, packGhost, unpackGhost, type GhostData } from './game/ghost';
import { Radio, RADIO } from './game/radio';
import { AudioEngine } from './audio/audio';
import { assetUrl, loadAssetIndexes } from './core/assets';
import { buildCar } from './car/carModel';
import { CAR_BY_ID, type CarDef } from './car/carDefs';
import { DT, type Vehicle } from './car/physics';
import { Race, type RaceEvent } from './game/race';
import { AIDriver } from './game/ai';
import { EVENTS, EVENT_BY_ID, FIRST_EVENT, isRace } from './game/events';
import { driveEvent, nextEvent as nextOpenEvent, keepClassification, newTitles, medalCount, clockLabel, CHAMPION_BONUS } from './game/career';
import { PhotoDriver } from './game/photoMode';
import { localBox, cropRect, photoPixelRatio, photoFileName, type CarBox } from './game/photoCam';
import { RIVAL_BY_ID, rivalCar, playerCar } from './game/roster';
import { TitleScreen } from './ui/title';
import { Hud } from './ui/hud';
import { ResultsScreen, PauseMenu, type ResultData, type ResultRow } from './ui/results';
import { CareerPage } from './ui/career';
import { GaragePage } from './ui/garage';
import { SettingsPage, keyName } from './ui/settings';
import { PhotoPanel, defaultPhotoSettings, composePhoto, canvasBlob, downloadBlob, type PhotoSettings } from './ui/photo';
import { CreditsPage } from './ui/credits';
import { money } from './ui/menu';
import { el } from './ui/dom';
import { clamp, easeInOutSine, lerp, smoothstep } from './core/math';

const params = new URLSearchParams(location.search);
const TEST = params.has('test');
/** Longest step one frame may advance the game (s). Test runs may raise it (?test&maxdt=1): a
 * software renderer draws about two frames a second, and playtests need the race at real speed. */
const MAX_DT = TEST && params.has('maxdt') ? Math.min(1, Math.max(0.02, Number(params.get('maxdt')) || 0.1)) : 0.1;
const MAX_STEPS = Math.ceil(MAX_DT / DT) + 2;

type Mode = 'title' | 'race' | 'paused' | 'results' | 'photo';
type PageName = 'career' | 'garage' | 'settings' | 'credits';

/** Relative GPU cost of each preset against High, to read a benchmark taken at any preset. */
const PRESET_COST: Record<QualityName, number> = { low: 0.42, medium: 0.7, high: 1, ultra: 1.6 };

const NO_INPUT: DriveInput = { throttle: 0, brake: 0, steer: 0, handbrake: false, wing: false, analogSteer: false };

class Game {
  readonly renderer: THREE.WebGLRenderer;
  readonly input = new Input();
  readonly save = new SaveStore();
  preset: QualityPreset;
  readonly dyn: DynamicResolution;
  readonly gpuGuess: QualityName;
  world!: World;
  track!: Track;
  routeId = '';
  post!: PostFX;
  readonly rig: CameraRig;
  readonly ui: HTMLDivElement;
  readonly hud: Hud;
  readonly title: TitleScreen;
  readonly results: ResultsScreen;
  readonly pauseMenu: PauseMenu;
  readonly careerPage: CareerPage;
  readonly garagePage: GaragePage;
  readonly settingsPage: SettingsPage;
  readonly creditsPage: CreditsPage;
  readonly photoPanel: PhotoPanel;
  readonly photo: PhotoDriver;
  /** photo mode's settings (one object for the session: the panel holds it) */
  readonly photoSettings: PhotoSettings = defaultPhotoSettings();
  private photoFrom: 'race' | 'paused' | 'results' = 'race';
  private photoBox: CarBox | null = null;
  private photoSaving = false;
  private photoBakeDue = false;
  private photoBakeAt = 0;
  private hourBeforePhoto: number | null = null;
  photosSaved = 0;
  /** the time the world animates by: it stands still in photo mode */
  private worldClock = 0;
  private carCentre = new THREE.Vector3();
  /** the menu page open over the title or the pause menu */
  page: PageName | null = null;
  private pageFrom: 'title' | 'pause' = 'title';
  /** garage: only the player's car, framed left of the panel */
  private showroom = false;
  private showroomCar: string | null = null;
  private routeNames = new Map<string, { name: string; area: string; theme: string }>();
  readonly radio: Radio;
  readonly audio = new AudioEngine();
  private others: Vehicle[] = [];
  race!: Race;
  eventId = FIRST_EVENT;
  views: CarView[] = [];
  private pool = new Map<string, CarView[]>();
  private playerView!: CarView;
  ghost: GhostCar | null = null;
  private ghostKey = '';
  mode: Mode = 'title';
  private acc = 0;
  private last = -1;
  clock = 0;
  private resultsAt = Infinity;
  private resultsTimer = 0;
  private unfinished = 0;
  private lastResult: { medal: number; newRecord: boolean; bestMs: number; credits: number; title: string | null; bonus: number } | null = null;
  private blendT = 1;
  /** Photo mode and test hooks: pin the time of day, or place the camera by hand. */
  hourOverride: number | null = null;
  freeCam: { pos: THREE.Vector3; look: THREE.Vector3; fov: number } | null = null;
  private blendPos = new THREE.Vector3();
  private camPos = new THREE.Vector3();
  private camLook = new THREE.Vector3();
  private blendQuat = new THREE.Quaternion();
  private blendFov = 42;
  private focus = new THREE.Vector3();
  private forceBake = true;
  private autopilot = params.get('autopilot') === '1';
  private lastCount = 4;
  private halfTipShown = false;
  fps = 0;
  private fpsAcc = 0;
  private fpsFrames = 0;
  frames = 0;

  constructor(private canvas: HTMLCanvasElement, gl: WebGL2RenderingContext) {
    this.save.load();
    const s = this.save.data.settings;
    this.input.keys = structuredClone(s.keys);
    this.renderer = new THREE.WebGLRenderer({ canvas, context: gl, antialias: false, powerPreference: 'high-performance' });
    this.renderer.toneMapping = THREE.NoToneMapping; // tone mapping happens in the post chain
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFShadowMap;
    installShaderChunks();
    this.gpuGuess = guessFromGpu(gl);
    const forced = params.get('quality') as QualityName | null;
    const name: QualityName = forced && PRESETS[forced] ? forced : s.quality === 'auto' ? s.autoPreset ?? this.gpuGuess : s.quality;
    this.preset = PRESETS[name];
    this.dyn = new DynamicResolution(this.preset);
    this.dyn.enabled = s.dynamicResolution && !forced;
    this.rig = new CameraRig(innerWidth / innerHeight, this.preset.far);
    this.rig.view = clamp(s.camera | 0, 0, CAMERA_NAMES.length - 1);
    this.rig.shakeScale = s.cameraShake;
    // UI
    this.ui = el('div');
    this.ui.id = 'ui';
    document.body.append(this.ui);
    this.hud = new Hud(this.ui);
    this.hud.units = s.units;
    this.audio.setVolumes(s);
    this.radio = new Radio(
      (who, text, secs, speaker) => { if (this.save.data.settings.subtitles) this.hud.say(who, text, secs, assetUrl('art', `portrait_${speaker}`)); },
      (id) => this.audio.playVoice(id),
    );
    this.title = new TitleScreen(this.ui, {
      drive: () => this.drive(),
      career: () => this.openPage('career'),
      garage: () => this.openPage('garage'),
      settings: () => this.openPage('settings'),
      credits: () => this.openPage('credits'),
    });
    this.careerPage = new CareerPage(this.ui, {
      progress: () => this.save.data.progress,
      unlockAll: () => this.save.data.settings.unlockAll,
      start: (id) => this.startEvent(id),
      back: () => this.closePage(),
      carFor: (id) => {
        const p = this.save.data.progress;
        const c = playerCar(p.ownedCars, p.currentCar, EVENT_BY_ID[id].classes);
        return { name: CAR_BY_ID[c.id].name, loan: c.loan };
      },
      route: (id) => this.routeInfo(id),
      postcard: (route) => assetUrl('art', `postcard_${route}`),
    });
    this.garagePage = new GaragePage(this.ui, {
      progress: () => this.save.data.progress,
      setupFor: (id) => this.carSetup(id),
      preview: (id) => { this.showroomCar = id; this.prepareRace(this.eventId); },
      save: () => this.save.save(),
      back: () => this.closePage(),
    });
    this.settingsPage = new SettingsPage(this.ui, {
      settings: () => this.save.data.settings,
      changed: (k) => this.settingChanged(k),
      autoName: () => { const n = this.save.data.settings.autoPreset ?? this.gpuGuess; return n[0].toUpperCase() + n.slice(1); },
      input: this.input,
      resetProgress: () => this.resetProgress(),
      back: () => this.closePage(),
    });
    this.creditsPage = new CreditsPage(this.ui, () => this.closePage());
    this.results = new ResultsScreen(this.ui, {
      next: () => this.nextEvent(),
      restart: () => this.restart(),
      menu: () => this.toTitle(),
      photo: () => this.enterPhoto(),
    });
    this.pauseMenu = new PauseMenu(this.ui, {
      resume: () => this.resume(),
      restart: () => this.restart(),
      camera: () => { this.cycleCamera(); this.pauseMenu.setCamera(CAMERA_NAMES[this.rig.view]); },
      photo: () => this.enterPhoto(),
      settings: () => this.openPage('settings'),
      title: () => this.toTitle(),
    });
    this.photo = new PhotoDriver(canvas, this.input);
    this.photoPanel = new PhotoPanel(this.ui, {
      settings: this.photoSettings,
      changed: (k) => this.photoChanged(k),
      resetCamera: () => {
        this.photo.cam.reset();
        this.photoSettings.fov = Math.round(this.photo.cam.fov);
        this.photoSettings.roll = 0;
      },
      save: () => void this.savePhoto(),
      back: () => this.exitPhoto(),
      keyFor: (a) => keyName(this.save.data.settings.keys[a][0] ?? ''),
    });
    // the first event the Drive button starts
    this.eventId = this.pickDriveEvent();
    this.loadRoute(EVENT_BY_ID[this.eventId].route);
    this.prepareRace(this.eventId);
    addEventListener('resize', () => this.resize());
    // Esc closes a menu page (after Input has seen the key: a key being rebound stops it there)
    addEventListener('keydown', (e) => {
      if (e.code !== 'Escape' || e.defaultPrevented || !this.page) return;
      e.preventDefault();
      this.closePage();
      this.input.consume();
    });
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) {
        if (this.mode === 'race') this.pause();
        this.audio.suspend();
      } else this.audio.resume();
    });
    addEventListener('blur', () => { if (this.mode === 'race' && this.race.state !== 'countdown') this.pause(); });
    this.resize();
  }

  // ---------- setup ----------

  private pickDriveEvent() {
    const forced = TEST ? params.get('event') : null;
    if (forced && EVENT_BY_ID[forced]) return forced;
    return driveEvent(this.save.data.progress, this.save.data.settings.unlockAll);
  }

  private routeInfo(id: string) {
    let r = this.routeNames.get(id);
    if (!r) {
      const def = ROUTES[id]();
      this.routeNames.set(id, (r = { name: def.name, area: def.area, theme: def.theme }));
    }
    return r;
  }

  /** Build the world for a route (kept when the next event uses the same one). */
  private loadRoute(route: string) {
    if (route === this.routeId) return;
    if (this.world) {
      for (const v of this.views) v.root.removeFromParent();
      this.ghost?.dispose();
      this.ghost = null;
      this.ghostKey = '';
      this.post.dispose();
      this.world.dispose();
    }
    this.routeId = route;
    this.track = new Track(ROUTES[route]());
    this.world = new World(this.renderer, this.track, this.preset);
    this.post = new PostFX(this.renderer, this.world.scene, this.rig.camera, this.preset);
    this.forceBake = true;
  }

  private carSetup(carId: string): CarSetup {
    const p = this.save.data.progress;
    return p.cars[carId] ?? defaultCarSetup(CAR_BY_ID[carId].paint);
  }

  /** A view for this car; reuses a pooled one with the same model and paint. */
  private takeView(def: CarDef, setup: CarSetup, number: number, car: Vehicle, spare: Map<string, CarView[]>) {
    const key = `${def.id}|${setup.paint}|${setup.accent}|${setup.finish}|${setup.decal}|${setup.wheels}|${number}`;
    const list = spare.get(key);
    let view = list?.pop();
    if (view) {
      view.car = car;
      view.root.visible = true;
    }
    else {
      view = new CarView(buildCar(def, setup, number), car);
      (view as CarView & { key?: string }).key = key;
    }
    this.world.scene.add(view.root);
    view.snap();
    view.sync(1, 0);
    const pooled = this.pool.get(key) ?? [];
    pooled.push(view);
    this.pool.set(key, pooled);
    return view;
  }

  /** New race for an event: cars on the grid, ghost loaded, nothing moving yet. */
  private prepareRace(eventId: string) {
    const def = EVENT_BY_ID[eventId];
    this.eventId = eventId;
    this.loadRoute(def.route);
    const s = this.save.data.settings, p = this.save.data.progress;
    const race = new Race(def, this.track);
    race.difficulty = s.difficulty;
    def.rivals.forEach((id, k) => {
      const r = RIVAL_BY_ID[id];
      race.addRacer(r.id, r.short, CAR_BY_ID[rivalCar(r, def.classes)], defaultCarSetup(r.colour), r.colour, r.style, k);
    });
    // the current car if the event allows its class, else the best one that fits (in the
    // garage, whichever car is on show)
    const carId = this.showroom && this.showroomCar && CAR_BY_ID[this.showroomCar]
      ? this.showroomCar
      : playerCar(p.ownedCars, CAR_BY_ID[p.currentCar] ? p.currentCar : 'albatross', def.classes).id;
    const setup = this.carSetup(carId);
    const player = race.addRacer('player', p.playerName || 'You', CAR_BY_ID[carId], setup, setup.paint, null, def.rivals.length);
    player.car.assists = { tcs: s.tcs, stability: s.stability, steerSensitivity: s.steerSensitivity };
    if (this.autopilot) {
      race.autopilot = new AIDriver(player.car, this.track, { id: 'pilot', name: 'Pilot', skill: 1, aggression: 0.6, line: 1, consistency: 1 });
      player.car.holoSolid = false;
      player.car.driftEnabled = true;
    }
    // ghost and splits of the best run
    const ghost = unpackGhost(this.save.loadGhost(eventId));
    race.bestSplits = ghost?.splits ?? null;
    this.race = race;
    this.others = race.racers.filter((r) => r !== player).map((r) => r.car);
    this.audio.setPlayerCar(CAR_BY_ID[carId]);
    // views: hand the old ones back to the pool, then take one per racer
    const spare = this.pool;
    this.pool = new Map();
    for (const v of this.views) v.root.removeFromParent();
    this.views = race.racers.map((r, k) => {
      const rv = r.ai ? RIVAL_BY_ID[r.id] : null;
      const st = rv ? defaultCarSetup(rv.colour) : setup;
      return this.takeView(r.car.def, st, r.ai ? 11 + k * 7 : 7, r.car, spare);
    });
    for (const list of spare.values()) for (const v of list) v.dispose();
    this.playerView = this.views[race.racers.indexOf(player)];
    if (!this.playerView.beam) this.playerView.addHeadlightBeam();
    this.setGhost(ghost);
    const rec = p.events[eventId];
    this.hud.bestMs = rec?.bestMs ?? Infinity;
    this.acc = 0;
    this.lastCount = 4;
    this.resultsAt = Infinity;
    this.lastResult = null;
    this.halfTipShown = false;
    this.radio.reset();
    this.hud.reset();
    this.world.setTime(this.hourOverride ?? race.hour, race.weather, def.sweep);
    if (this.showroom) for (const v of this.views) v.root.visible = v === this.playerView;
  }

  private setGhost(data: GhostData | null) {
    const key = data ? `${this.eventId}|${data.ms}|${data.car}|${data.paint}` : '';
    if (key === this.ghostKey) {
      if (this.ghost) this.world.scene.add(this.ghost.vis.root);
      return;
    }
    this.ghost?.dispose();
    this.ghost = null;
    this.ghostKey = key;
    if (!data || !CAR_BY_ID[data.car]) return;
    const vis = buildCar(CAR_BY_ID[data.car], { ...defaultCarSetup(data.paint) }, 0);
    this.ghost = new GhostCar(vis, data);
    this.world.scene.add(vis.root);
  }

  // ---------- flow ----------

  private setMode(m: Mode) {
    this.mode = m;
    this.input.blocked = m !== 'race';
    this.input.consume(); // drop keys pressed on the way in (Enter on a button)
    document.body.classList.toggle('racing', m === 'race');
    document.body.classList.toggle('photo-mode', m === 'photo');
  }

  /** Title → racing: the one click a judge needs. */
  drive() {
    if (this.mode !== 'title' || this.page) return;
    this.startAudio();
    this.title.hide();
    (document.activeElement as HTMLElement | null)?.blur();
    this.beginRace(true);
  }

  private beginRace(fromTitle: boolean) {
    this.results.hide();
    this.pauseMenu.hide();
    this.hud.show();
    this.setMode('race');
    const car = this.race.player.car;
    this.playerView.sync(1, this.world.atm.lights);
    if (fromTitle) {
      // ease from the title orbit into the chase camera
      this.blendPos.copy(this.rig.camera.position);
      this.blendQuat.copy(this.rig.camera.quaternion);
      this.blendFov = this.rig.camera.fov;
      this.blendT = 0;
    } else this.blendT = 1;
    this.rig.snap(car, this.playerView.root);
    this.radio.say('start', this.clock, { force: true });
    this.tip('drift', 'Hold <kbd>Space</kbd> through corners to <b>drift</b>. Drifting charges your <b>Driftwing</b>.', 6.5);
  }

  /** Enter: a fresh start in well under half a second (no loading, views reused). */
  restart() {
    if (this.mode === 'title') return;
    this.startAudio();
    this.prepareRace(this.eventId);
    this.beginRace(false);
  }

  /** Audio may only start from a click or key press. */
  private startAudio() {
    const first = !this.audio.ctx;
    this.audio.unlock();
    if (first && this.audio.ctx) void this.audio.preloadVoice(Object.values(RADIO).flat().map((l) => l.id));
  }

  private nextEvent() {
    const next = nextOpenEvent(this.eventId, this.save.data.progress, this.save.data.settings.unlockAll) ?? this.eventId;
    this.prepareRace(next);
    this.beginRace(false);
  }

  /** Career: start the chosen event straight from the menu. */
  private startEvent(id: string) {
    if (this.mode !== 'title' || !EVENT_BY_ID[id]) return;
    this.page = null;
    this.careerPage.hide();
    this.prepareRace(id);
    this.drive();
  }

  private toTitle() {
    this.closePage();
    this.results.hide();
    this.pauseMenu.hide();
    this.hud.hide();
    this.prepareRace(this.pickDriveEvent());
    this.setMode('title');
    this.showTitle();
  }

  private showTitle() {
    const p = this.save.data.progress;
    const stats: [string, string][] = p.firstRaceDone ? [['Credits', money(p.credits)], ['Medals', `${medalCount(p)} / ${EVENTS.length}`]] : [];
    this.title.show(EVENT_BY_ID[this.eventId].name, stats);
  }

  // ---------- menu pages ----------

  private openPage(name: PageName) {
    if (this.page || (this.mode !== 'title' && this.mode !== 'paused')) return;
    this.pageFrom = this.mode === 'paused' ? 'pause' : 'title';
    if (name === 'garage' && this.pageFrom !== 'title') return;
    this.page = name;
    this.title.hide();
    this.pauseMenu.hide();
    if (name === 'career') this.careerPage.show(this.eventId);
    else if (name === 'garage') {
      this.showroom = true;
      this.rig.shift = 0.2;
      this.garagePage.show();
    } else if (name === 'settings') this.settingsPage.show();
    else this.creditsPage.show(assetUrl('art', 'boot'));
  }

  private closePage() {
    const name = this.page;
    if (!name) return;
    this.page = null;
    this.careerPage.hide();
    this.garagePage.hide();
    this.settingsPage.hide();
    this.creditsPage.hide();
    if (name === 'garage') {
      this.showroom = false;
      this.showroomCar = null;
      this.rig.shift = 0;
    }
    if (this.pageFrom === 'pause' && this.mode === 'paused') {
      this.pauseMenu.show(CAMERA_NAMES[this.rig.view]);
      return;
    }
    // a new car, or "Open all events", can change what Drive starts
    const id = this.pickDriveEvent();
    if (name === 'garage' || id !== this.eventId) this.prepareRace(id);
    this.showTitle();
  }

  private settingChanged(k: keyof Settings) {
    const s = this.save.data.settings;
    switch (k) {
      case 'quality': {
        const name = s.quality === 'auto' ? s.autoPreset ?? this.gpuGuess : s.quality;
        if (name !== this.preset.name) this.applyPreset(PRESETS[name]);
        break;
      }
      case 'dynamicResolution':
        this.dyn.enabled = s.dynamicResolution && !params.get('quality');
        if (!this.dyn.enabled) { this.dyn.reset(this.preset); this.resize(); }
        break;
      case 'master': case 'music': case 'sfx': case 'voice':
        this.audio.setVolumes(s);
        break;
      case 'units': this.hud.units = s.units; break;
      case 'cameraShake': this.rig.shakeScale = s.cameraShake; break;
      case 'camera':
        this.rig.view = clamp(s.camera | 0, 0, CAMERA_NAMES.length - 1);
        if (this.mode === 'paused') this.rig.snap(this.race.player.car, this.playerView.root);
        break;
      case 'tcs': case 'stability': case 'steerSensitivity':
        this.race.player.car.assists = { tcs: s.tcs, stability: s.stability, steerSensitivity: s.steerSensitivity };
        break;
      case 'keys': this.input.keys = structuredClone(s.keys); break;
      default: break;
    }
    this.save.touchSettings();
  }

  /** Settings → Save → Erase: progress, cars and ghosts go; settings stay. */
  private resetProgress() {
    const settings = this.save.data.settings;
    this.save.resetAll();
    this.save.data.settings = settings;
    this.save.data.progress.rev = 1;
    this.save.saveNow();
    if (this.pageFrom === 'title') this.prepareRace(this.pickDriveEvent());
  }

  pause() {
    if (this.mode !== 'race') return;
    this.setMode('paused');
    if (this.race.rewinding) this.race.endRewind();
    this.pauseMenu.show(CAMERA_NAMES[this.rig.view]);
  }

  private resume() {
    if (this.mode !== 'paused') return;
    this.pauseMenu.hide();
    (document.activeElement as HTMLElement | null)?.blur();
    this.setMode('race');
    this.last = -1;
  }

  private cycleCamera() {
    this.rig.view = (this.rig.view + 1) % CAMERA_NAMES.length;
    this.rig.snap(this.race.player.car, this.playerView.root);
    this.save.data.settings.camera = this.rig.view;
    this.save.touchSettings();
    if (this.mode === 'race') this.hud.showBanner(CAMERA_NAMES[this.rig.view], '', '', 0.9);
  }

  /** R: back on the road, facing the right way, in one frame. */
  private respawn() {
    const race = this.race;
    if (race.state !== 'racing' || race.player.finished) return;
    race.respawn(race.player);
    this.playerView.snap();
    this.playerView.sync(1, this.world.atm.lights);
    this.rig.snap(race.player.car, this.playerView.root);
  }

  private tip(key: string, html: string, seconds = 5) {
    const tips = this.save.data.progress.tips;
    if (tips[key]) return;
    tips[key] = true;
    this.hud.showTip(html, seconds);
    this.save.save();
  }

  // ---------- results ----------

  /** Store the result the moment the player finishes, so a reload can't lose it. */
  private recordResult() {
    const race = this.race, p = race.player;
    const prog = this.save.data.progress;
    const prev: EventRecord = prog.events[this.eventId] ?? { medal: 0, bestMs: Infinity, bestScore: 0, position: 0, plays: 0 };
    const medal = race.medal();
    const valid = !race.sunsetHit;
    const newRecord = valid && p.finishMs < prev.bestMs;
    const factor = [0.25, 0.5, 0.7, 1, 1.3][medal];
    const credits = Math.round(race.def.reward * factor + race.score * 0.05);
    prog.events[this.eventId] = {
      medal: Math.max(prev.medal, medal),
      bestMs: valid ? Math.min(prev.bestMs, p.finishMs) : prev.bestMs,
      bestScore: Math.max(prev.bestScore, race.score),
      position: prev.position > 0 ? Math.min(prev.position, p.position) : p.position,
      plays: prev.plays + 1,
    };
    prog.credits += credits;
    prog.firstRaceDone = true;
    // races: the finishing order counts for the championship (the player's best finish)
    let title: string | null = null, bonus = 0;
    if (isRace(race.def.type)) {
      const order = [...race.racers].sort((a, b) => a.position - b.position).map((r) => r.id);
      if (keepClassification(prog.classification[this.eventId], order)) prog.classification[this.eventId] = order;
      for (const c of newTitles(prog)) {
        prog.champions.push(c.id);
        bonus += CHAMPION_BONUS[c.id];
        title ??= c.name;
      }
      prog.credits += bonus;
    }
    if (newRecord && race.ghost.length > 10) {
      const carId = p.car.def.id;
      this.save.saveGhost(this.eventId, packGhost(race.ghost, p.finishMs, carId, this.carSetup(carId).paint, race.splits));
    }
    this.save.save();
    this.lastResult = { medal, newRecord, bestMs: Math.min(prev.bestMs, valid ? p.finishMs : Infinity), credits, title, bonus };
  }

  private resultData(): ResultData {
    const race = this.race, p = race.player, r = this.lastResult!;
    const rows: ResultRow[] = [...race.racers].sort((a, b) => a.position - b.position).map((x) => ({
      position: x.position,
      name: x.name,
      colour: x.colour,
      ms: x.finished ? x.finishMs : null,
      gap: `${Math.max(0, Math.round(race.totalLength - x.progress))} m to go`,
      me: x === p,
    }));
    const next = nextOpenEvent(this.eventId, this.save.data.progress, this.save.data.settings.unlockAll);
    return {
      title: race.sunsetHit ? 'The sun has set' : p.position === 1 ? 'Victory' : `P${p.position}`,
      event: `${race.def.name} · ${this.track.def.name}`,
      note: r.title ? `${r.title} champion · ${money(r.bonus)} bonus` : undefined,
      medal: r.medal,
      newRecord: r.newRecord,
      timeMs: p.finishMs,
      bestMs: r.bestMs,
      score: race.score,
      credits: r.credits,
      rows,
      nextLabel: next ? 'Next event' : 'Race again',
    };
  }

  // ---------- events ----------

  private onRaceEvent(e: RaceEvent) {
    const race = this.race;
    this.hud.onEvent(e, race);
    this.audio.onEvent(e);
    const now = this.clock;
    switch (e.type) {
      case 'wingFull':
        this.radio.say('wingFull', now, { cooldown: 30 });
        this.tip('gate', 'Wing charged! Drive onto a ramp with a <b>cyan wing gate</b>, fast and straight, to glide the shortcut.', 6);
        break;
      case 'gate':
        if (!e.open && e.reason && e.reason !== 'Wing not charged') this.radio.say('gateRefused', now, { cooldown: 25 });
        break;
      case 'glideEnd':
        this.radio.say(e.clean ? 'glideClean' : 'glideRough', now, { cooldown: 8, force: e.clean });
        this.rig.bump(e.clean ? 0.25 : 0.6);
        break;
      case 'position': {
        if (e.to === 1) this.radio.say('lead', now, { cooldown: 20 });
        else if (e.from === 1) this.radio.say('lostLead', now, { cooldown: 20 });
        else if (e.to > e.from) {
          const by = race.racers.find((r) => r.position === e.from && r !== race.player);
          if (by) this.radio.say(`passed_${by.id}`, now, { cooldown: 30 });
        }
        break;
      }
      case 'impact':
        this.rig.bump(Math.min(1, e.speed / 18));
        if (e.racer !== 'wall' && e.speed > 3) this.radio.say(`bump_${e.racer}`, now, { cooldown: 30 });
        if (e.racer === 'wall' && e.speed > 9) this.tip('rewind', 'Made a mistake? Hold <kbd>Q</kbd> to <b>rewind</b>, or press <kbd>R</kbd> to reset.', 5);
        break;
      case 'finalLap':
        this.radio.say('finalLap', now, { force: true });
        break;
      case 'respawn':
        this.radio.say('respawn', now, { cooldown: 25 });
        break;
      case 'finish': {
        this.recordResult();
        this.radio.say(e.position === 1 ? 'win' : e.position <= 3 ? 'podium' : 'finish', now, { force: true });
        this.resultsAt = this.clock + 2.8;
        break;
      }
      default:
        break;
    }
  }

  // ---------- per frame ----------

  private handleActions() {
    const acts = this.input.consume();
    if (this.mode === 'photo') {
      for (const a of acts) {
        if (a === 'photo' || a === 'pause') { this.exitPhoto(); return; }
        if (a === 'hud' || a === 'camera') this.photoPanel.toggleClean();
      }
      return;
    }
    if (this.mode !== 'race') {
      if (this.mode === 'paused' && !this.page && acts.includes('pause')) this.resume();
      else if ((this.mode === 'paused' || this.mode === 'results') && !this.page && acts.includes('photo')) this.enterPhoto();
      return;
    }
    for (const a of acts) {
      switch (a) {
        case 'restart': this.restart(); return;
        case 'respawn': this.respawn(); break;
        case 'camera': this.cycleCamera(); break;
        case 'pause': this.pause(); return;
        case 'photo': this.enterPhoto(); return;
        case 'hud': this.hud.toggle(); break;
        default: break;
      }
    }
  }

  // ---------- photo mode ----------

  /** F, or Photo mode in the pause menu or on the results: the race stands still. */
  enterPhoto() {
    const from = this.mode;
    if ((from !== 'race' && from !== 'paused' && from !== 'results') || this.page) return;
    this.photoFrom = from;
    if (this.race.rewinding) {
      this.race.endRewind();
      for (const v of this.views) v.snap();
    }
    this.pauseMenu.hide();
    this.results.setVisible(false);
    this.hud.hide();
    const s = this.photoSettings;
    this.hourBeforePhoto = this.hourOverride;
    s.hour = (((this.hourOverride ?? this.race.hour) % 24) + 24) % 24;
    s.roll = 0;
    this.hourOverride = s.hour;
    this.playerView.sync(1, this.world.atm.lights);
    this.photoBox = localBox(this.playerView.root);
    this.playerView.root.localToWorld(this.carCentre.set(0, 0.55, 0));
    this.photo.begin(this.rig.camera, this.carCentre);
    s.fov = Math.round(this.photo.cam.fov);
    this.photo.cam.fov = s.fov;
    this.photo.cam.roll = 0;
    if (s.dof) this.post.setDepthOfField(true);
    this.setMode('photo');
    this.photoPanel.show();
  }

  /** Back to where photo mode was opened from, with the race's own light. */
  exitPhoto() {
    if (this.mode !== 'photo') return;
    this.photo.end();
    this.photoPanel.hide();
    this.photoBox = null;
    this.hourOverride = this.hourBeforePhoto;
    this.forceBake = true;
    this.post.setDepthOfField(false);
    this.post.setVignette(0.5);
    this.post.state.exposure = 1;
    this.post.state.filter = 0;
    const car = this.race.player.car;
    if (this.photoFrom === 'results') {
      this.setMode('results');
      this.results.setVisible(true);
      return;
    }
    this.rig.snap(car, this.playerView.root);
    this.hud.show();
    if (this.photoFrom === 'paused') {
      this.setMode('paused');
      this.pauseMenu.show(CAMERA_NAMES[this.rig.view]);
    } else {
      this.setMode('race');
      this.last = -1;
    }
  }

  private photoChanged(k: keyof PhotoSettings) {
    const s = this.photoSettings;
    switch (k) {
      case 'fov': this.photo.cam.fov = s.fov; break;
      case 'roll': this.photo.cam.roll = THREE.MathUtils.degToRad(s.roll); break;
      case 'hour': this.hourOverride = s.hour; this.photoBakeDue = true; break;
      case 'dof': this.post.setDepthOfField(s.dof); break;
      default: break; // the rest is read every frame
    }
  }

  /** Draw the frame again at photo size (at least 1920 wide), crop it, sign it, download it. */
  private async savePhoto() {
    if (this.photoSaving || this.mode !== 'photo') return;
    this.photoSaving = true;
    this.photoPanel.busy(true);
    const s = this.photoSettings;
    try {
      const gl = this.renderer.getContext();
      const maxSize = Math.min(gl.getParameter(gl.MAX_TEXTURE_SIZE) as number, gl.getParameter(gl.MAX_RENDERBUFFER_SIZE) as number);
      const w = Math.max(1, innerWidth), h = Math.max(1, innerHeight);
      const place = this.routeInfo(EVENT_BY_ID[this.eventId].route).name;
      let image: HTMLCanvasElement;
      try {
        this.renderer.setPixelRatio(photoPixelRatio(w, devicePixelRatio || 1, maxSize));
        this.post.setSize(w, h);
        this.updateEffects();
        this.world.update(this.worldClock, this.rig.camera, this.focus);
        this.post.update(this.world.atm);
        this.post.render(0);
        // the frame must be copied before this task ends (the canvas does not keep it)
        const src = this.renderer.domElement;
        image = composePhoto(src, cropRect(src.width, src.height, s.frame), s.stamp ? { place, time: clockLabel(s.hour) } : null);
      } finally {
        this.resize();
      }
      const blob = await canvasBlob(image);
      const name = photoFileName(place, new Date());
      downloadBlob(blob, name);
      this.audio.shutter();
      this.photoPanel.saved(name);
      this.photosSaved++;
    } catch (err) {
      console.warn('photo not saved', err);
      this.photoPanel.failed('The photo could not be saved. A smaller window may help.');
    } finally {
      this.photoSaving = false;
      this.photoPanel.busy(false);
    }
  }

  private stepRace(dt: number) {
    const race = this.race;
    const rewind = this.mode === 'race' && (this.input.held('rewind') || this.input.padRewindHeld()) && race.state === 'racing';
    if (rewind) {
      const more = race.rewindStep(dt);
      for (const v of this.views) v.snap();
      this.acc = 0;
      this.hud.showBanner('Rewind', 'cyan', more ? 'Let go to drive' : 'That is as far back as it goes', 0.15);
      return;
    }
    if (race.rewinding) {
      race.endRewind();
      for (const v of this.views) v.snap();
    }
    const input = this.mode === 'race' ? this.input.drive() : NO_INPUT;
    this.acc += dt;
    let steps = 0;
    while (this.acc >= DT && steps < MAX_STEPS) {
      race.step(input);
      for (const v of this.views) v.capture();
      for (const e of race.events) this.onRaceEvent(e);
      this.acc -= DT;
      steps++;
    }
    if (steps >= MAX_STEPS) this.acc = 0;
    // countdown beats
    if (race.state === 'countdown') {
      const n = Math.ceil(race.countdown - 0.2);
      if (n !== this.lastCount) { this.lastCount = n; this.audio.beep(n <= 0); }
    }
    if (!this.halfTipShown && race.meter >= 0.5) {
      this.halfTipShown = true;
      this.tip('boost', 'Half a wing: press <kbd>Shift</kbd> for a <b>boost</b>, or keep drifting to fill it for a wing gate.', 5);
    }
  }

  private updateCamera(dt: number) {
    const race = this.race;
    const car = race.player.car;
    const root = this.playerView.root;
    const cam = this.rig.camera;
    if (this.mode === 'photo') {
      const t = this.track;
      this.playerView.root.localToWorld(this.carCentre.set(0, 0.55, 0));
      this.photo.cam.apply(cam, this.carCentre, (x, z) => Math.max(0, t.terrainHeight(x, z)), this.photoBox ?? undefined);
    } else if (this.freeCam) {
      cam.position.copy(this.freeCam.pos);
      cam.lookAt(this.freeCam.look);
      if (cam.fov !== this.freeCam.fov) { cam.fov = this.freeCam.fov; cam.updateProjectionMatrix(); }
    } else if (this.mode === 'title' && this.showroom) {
      // garage: the car turns on the spot; the camera waits on the road ahead of it
      const t = this.track, i = car.index, p = root.position;
      const lat = (p.x - t.x[i]) * t.rx[i] + (p.z - t.z[i]) * t.rz[i];
      const px = p.x + t.tx[i] * 7.6 - t.rx[i] * lat * 0.5;
      const pz = p.z + t.tz[i] * 7.6 - t.rz[i] * lat * 0.5;
      this.camPos.set(px, Math.max(p.y + 1.3, t.terrainHeight(px, pz, i) + 0.8), pz);
      this.camLook.set(p.x, p.y + 0.6, p.z);
      this.rig.place(this.camPos, this.camLook, 40);
    } else if (this.mode === 'title') {
      this.rig.orbit(this.clock, root.position, 7.6, 1.4, 0.06, this.track, car.index);
    } else if (this.mode === 'results') {
      this.rig.orbit(this.clock, root.position, 8.5, 1.8, 0.09, this.track, car.index);
    } else if (this.mode === 'race') {
      this.rig.follow(dt, car, root, this.track);
      if (this.blendT < 1) {
        this.blendT = Math.min(1, this.blendT + dt / 1.2);
        const e = easeInOutSine(this.blendT);
        cam.position.lerpVectors(this.blendPos, cam.position, e);
        cam.quaternion.slerpQuaternions(this.blendQuat, cam.quaternion, e);
        cam.fov = lerp(this.blendFov, cam.fov, e);
        cam.updateProjectionMatrix();
      }
    }
    cam.updateMatrixWorld();
  }

  private updateEffects() {
    const s = this.save.data.settings;
    const car = this.race.player.car;
    const st = this.post.state;
    if (this.mode === 'photo') {
      const p = this.photoSettings;
      st.speedBlur = 0;
      st.aberration = 0;
      st.filter = p.filter;
      st.exposure = 2 ** p.ev;
      this.post.setVignette(p.vignette);
      if (p.dof) {
        const d = p.focusCar ? this.photo.cam.distanceTo(this.carCentre) : p.focus;
        this.post.setFocus(d, Math.max(0.35, d * (0.95 - 0.8 * p.blur)), 0.6 + p.blur * 6.4);
        if (p.focusCar) this.photoPanel.syncFocus(d);
      }
      return;
    }
    const racing = this.mode === 'race' || this.mode === 'results';
    const blur = racing && s.motionBlur ? smoothstep(30, 85, car.speed) * 0.45 + (car.boost > 0 ? 0.25 : 0) + (car.glideGate ? 0.2 : 0) : 0;
    st.speedBlur = lerp(st.speedBlur, Math.min(1, blur), 0.1);
    const ca = racing ? (car.boost > 0 ? 0.7 : 0) + (car.glideGate ? 0.5 : 0) : 0;
    st.aberration = lerp(st.aberration, ca, 0.08);
    st.filter = this.race.rewinding ? 3 : 0;
  }

  frame = (now: number) => {
    requestAnimationFrame(this.frame);
    if (document.hidden) { this.last = -1; return; }
    let dt = this.last < 0 ? 1 / 60 : (now - this.last) / 1000;
    this.last = now;
    const frameMs = dt * 1000;
    dt = Math.min(dt, MAX_DT);
    this.clock += dt;
    if (this.mode !== 'photo') this.worldClock += dt;
    this.handleActions();
    if (this.mode === 'photo') {
      const pad = this.photo.update(dt);
      if (pad.back) this.exitPhoto();
      else if (pad.save) void this.savePhoto();
      // a new time of day re-lights the reflections, at most five times a second while dragging
      if (this.photoBakeDue && this.clock - this.photoBakeAt > 0.2) {
        this.forceBake = true;
        this.photoBakeDue = false;
        this.photoBakeAt = this.clock;
      }
    }
    const race = this.race;
    if (this.mode === 'race' || this.mode === 'results') this.stepRace(dt);
    if (this.mode === 'race' && race.state === 'finished' && this.clock >= this.resultsAt) {
      this.resultsAt = Infinity;
      this.hud.hide();
      this.setMode('results');
      this.results.show(this.resultData());
      this.resultsTimer = 0;
      this.unfinished = race.racers.filter((r) => !r.finished).length;
    }
    if (this.mode === 'results') {
      // rivals keep racing behind the sheet; their times fill in as they finish
      this.resultsTimer += dt;
      if (this.resultsTimer > 0.5) {
        this.resultsTimer = 0;
        const unfinished = race.racers.filter((r) => !r.finished).length;
        if (unfinished !== this.unfinished) { this.unfinished = unfinished; this.results.updateRows(this.resultData().rows); }
      }
    }
    const alpha = this.mode === 'race' || this.mode === 'results' ? clamp(this.acc / DT, 0, 1) : 1;
    // sky: the race's sweep position drives the time of day
    this.world.setTime(this.hourOverride ?? race.hour, race.weather, race.def.sweep);
    const lights = this.world.atm.lights;
    for (const v of this.views) v.sync(alpha, lights);
    if (this.showroom) {
      // the garage turntable
      this.playerView.root.rotation.y += this.clock * 0.32;
      this.playerView.root.updateMatrixWorld();
    }
    this.ghost?.update(race.state === 'countdown' ? 0 : race.time + (race.rewinding ? 0 : alpha * DT));
    if (this.ghost && (this.showroom || this.mode === 'photo')) this.ghost.vis.root.visible = false;
    this.updateCamera(dt);
    this.focus.copy(this.playerView.root.position);
    this.world.update(this.worldClock, this.rig.camera, this.focus, this.forceBake);
    this.forceBake = false;
    this.updateEffects();
    const live = this.mode === 'race' || this.mode === 'results';
    const still = this.mode === 'paused' || this.mode === 'photo';
    if (live || still) this.audio.update(dt, race.player.car, this.others, this.rig.camera, { paused: !live || race.rewinding, rain: this.world.atm.rain, racing: live, coast: 0.6 });
    else this.audio.idle();
    this.audio.setScene({
      music: this.mode === 'title' ? 'title' : this.mode === 'results' || (this.mode === 'photo' && this.photoFrom === 'results') ? 'results' : 'race',
      sun: this.world.atm.sunDir.y,
      place: this.track.def.theme === 'harbour' ? 'harbour' : 'coast',
      rain: this.world.atm.rain,
      crowd: this.crowdNear(),
      gliding: this.mode === 'race' && !!race.player.car.glideGate,
      paused: still,
    });
    this.post.update(this.world.atm);
    this.post.render(dt);
    if (this.mode === 'race' || this.mode === 'paused') {
      const car = race.player.car;
      const rpm = car.rpm / car.def.physics.redline;
      this.hud.update(dt, race, rpm, rpm > 0.93);
    }
    // frame rate and dynamic resolution
    this.frames++;
    this.fpsAcc += frameMs;
    this.fpsFrames++;
    if (this.fpsAcc >= 500) { this.fps = (this.fpsFrames * 1000) / this.fpsAcc; this.fpsAcc = 0; this.fpsFrames = 0; }
    if (this.mode === 'race' && this.dyn.sample(frameMs, dt)) this.resize();
  };

  /** 1 near the start or finish line, fading to 0 by 160 m: the crowd's ambience. */
  private crowdNear() {
    const t = this.track, p = this.focus;
    let d = Math.hypot(p.x - t.x[0], p.z - t.z[0]);
    if (!t.closed) d = Math.min(d, Math.hypot(p.x - t.x[t.n - 1], p.z - t.z[t.n - 1]));
    return 1 - smoothstep(30, 160, d);
  }

  resize() {
    const w = Math.max(1, innerWidth), h = Math.max(1, innerHeight);
    const pr = Math.min(devicePixelRatio || 1, this.preset.maxPixelRatio) * this.dyn.scale;
    this.renderer.setPixelRatio(pr);
    this.post.setSize(w, h);
    this.rig.setAspect(w / h);
  }

  applyPreset(p: QualityPreset) {
    this.preset = p;
    this.world.applyPreset(p);
    this.post.build(p);
    this.dyn.reset(p);
    this.rig.camera.far = p.far;
    this.rig.camera.updateProjectionMatrix();
    this.resize();
  }

  /** Time a few synchronised frames and pick a preset (first visit only). */
  private benchmark() {
    const s = this.save.data.settings;
    if (s.quality !== 'auto' || s.autoPreset || params.get('quality')) return;
    if (this.gpuGuess === 'low') { s.autoPreset = 'low'; this.save.touchSettings(); return; }
    const gl = this.renderer.getContext();
    const px = new Uint8Array(4);
    const times: number[] = [];
    const t0 = performance.now();
    for (let k = 0; k < 16 && performance.now() - t0 < 1500; k++) {
      const a = performance.now();
      this.rig.orbit(this.clock + k * 0.04, this.playerView.root.position, 7.6, 1.4, 0.06, this.track, this.race.player.car.index);
      this.rig.camera.updateMatrixWorld();
      this.world.update(this.clock, this.rig.camera, this.focus);
      this.post.render(1 / 60);
      gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px);
      if (k >= 3) times.push(performance.now() - a);
    }
    if (times.length < 4) return;
    times.sort((a, b) => a - b);
    const median = times[times.length >> 1];
    const pick = pickFromBenchmark(median / PRESET_COST[this.preset.name], this.gpuGuess);
    s.autoPreset = pick;
    this.save.touchSettings();
    if (pick !== this.preset.name) this.applyPreset(PRESETS[pick]);
  }

  /** First frame, benchmark, then the title fades in over the running scene. */
  start() {
    const race = this.race;
    this.world.setTime(this.hourOverride ?? race.hour, race.weather, race.def.sweep);
    for (const v of this.views) v.sync(1, this.world.atm.lights);
    this.rig.orbit(0, this.playerView.root.position, 7.6, 1.4, 0.06, this.track, race.player.car.index);
    this.focus.copy(this.playerView.root.position);
    this.world.update(0, this.rig.camera, this.focus, true);
    this.post.update(this.world.atm);
    this.post.render(1 / 60);
    this.benchmark();
    this.setMode('title');
    this.showTitle();
    const boot = document.getElementById('boot');
    if (boot) {
      boot.classList.add('gone');
      setTimeout(() => boot.remove(), 800);
    }
    requestAnimationFrame(this.frame);
  }
}

function boot() {
  const app = document.getElementById('app')!;
  const canvas = document.createElement('canvas');
  canvas.tabIndex = -1;
  const gl = canvas.getContext('webgl2', { antialias: false, alpha: false, depth: true, stencil: false, powerPreference: 'high-performance' });
  if (!gl) {
    document.getElementById('nogl')!.style.display = 'grid';
    document.getElementById('boot')?.remove();
    return;
  }
  app.append(canvas);
  const game = new Game(canvas, gl);
  game.start();
  if (TEST) (window as unknown as { __dw: unknown }).__dw = game;
}

boot();
