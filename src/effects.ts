import OBR, { buildEffect, type Item } from "@owlbear-rodeo/sdk";
import { SKSL } from "./shaders";
import { CONTINUOUS, DEFAULT_STATE, IMPACT_DURATION, LOCAL, REDUCE_KEY, STATE_KEY, isTarget, type Continuous, type ImpactMsg, type Kind, type State } from "./shared";

/** Efekty ruchu, ktore gracz moze oslabic w swoich ustawieniach. */
const MOTION: Kind[] = ["impact", "fisheye", "wave"];
const reduced = () => { try { return localStorage.getItem(REDUCE_KEY) === "1"; } catch { return false; } };
const effStrength = (kind: Kind, s: number) => (reduced() && MOTION.includes(kind) ? s * 0.35 : s);

type Meta = { kind: Kind; start: number; strength: number; center?: { x: number; y: number } | null; until?: number };
const meta = (i: Item) => i.metadata[LOCAL] as Meta | undefined;

function uniforms(m: Meta, t: number) {
  const u: { name: string; value: number | { x: number; y: number } }[] = [
    { name: "t", value: t },
    { name: "strength", value: effStrength(m.kind, m.strength) },
  ];
  if (m.kind === "impact") {
    u.push({ name: "center", value: m.center ?? { x: 0, y: 0 } });
    u.push({ name: "useCenter", value: m.center ? 1 : 0 });
  }
  return u;
}

function build(m: Meta) {
  return buildEffect()
    .effectType("VIEWPORT")
    .layer("POST_PROCESS")
    .sksl(SKSL[m.kind])
    .uniforms(uniforms(m, 0))
    .locked(true)
    .disableHit(true)
    .name("Efekt bossa")
    .metadata({ [LOCAL]: m })
    .build();
}

/** Zarzadza lokalnymi efektami w przegladarce tego gracza. */
export class Effects {
  private timer: number | null = null;
  constructor(private me: string) {}

  /** Uzgadnia efekty ciagle ze stanem w metadanych sceny. */
  async syncState() {
    if (!(await OBR.scene.isReady())) return;
    const st = ((await OBR.scene.getMetadata())[STATE_KEY] as State | undefined) ?? DEFAULT_STATE;
    const want = new Set<Continuous>(isTarget(st.targets, this.me) ? CONTINUOUS.map((c) => c.id).filter((k) => st.on[k]) : []);
    const local = await OBR.scene.local.getItems((i) => !!meta(i));
    const cont = local.filter((i) => meta(i)!.kind !== "impact");
    const del = cont.filter((i) => !want.has(meta(i)!.kind as Continuous)).map((i) => i.id);
    if (del.length) await OBR.scene.local.deleteItems(del);
    const have = new Set(cont.map((i) => meta(i)!.kind));
    const toUpdate = cont.filter((i) => want.has(meta(i)!.kind as Continuous) && meta(i)!.strength !== st.strength);
    if (toUpdate.length) {
      await OBR.scene.local.updateItems(toUpdate.map((i) => i.id), (ds) => {
        for (const d of ds) d.metadata[LOCAL] = { ...(d.metadata[LOCAL] as Meta), strength: st.strength };
      });
    }
    const add = [...want].filter((k) => !have.has(k)).map((kind) => build({ kind, start: Date.now(), strength: st.strength }));
    if (add.length) await OBR.scene.local.addItems(add);
    this.ensureTimer();
  }

  /** Jednorazowe uderzenie (wiadomosc od DM-a). */
  async impact(msg: ImpactMsg) {
    if (!isTarget(msg.targets, this.me) || !(await OBR.scene.isReady())) return;
    const now = Date.now();
    await OBR.scene.local.addItems([build({ kind: "impact", start: now, strength: msg.strength, center: msg.center, until: now + IMPACT_DURATION * 1000 })]);
    this.ensureTimer();
  }

  /** Co ~33 ms: aktualizuje czas t w efektach i usuwa zakonczone uderzenia. */
  private ensureTimer() {
    if (this.timer !== null) return;
    this.timer = window.setInterval(() => this.tick().catch((e) => console.error("[boss]", e)), 33);
  }

  private busy = false;
  private async tick() {
    if (this.busy) return;
    this.busy = true;
    try {
      const local = await OBR.scene.local.getItems((i) => !!meta(i));
      if (!local.length) { window.clearInterval(this.timer!); this.timer = null; return; }
      const now = Date.now();
      const done = local.filter((i) => meta(i)!.until && now > meta(i)!.until!).map((i) => i.id);
      if (done.length) await OBR.scene.local.deleteItems(done);
      const live = local.filter((i) => !done.includes(i.id));
      if (live.length) {
        await OBR.scene.local.updateItems(live.map((i) => i.id), (ds) => {
          for (const d of ds) {
            const m = d.metadata[LOCAL] as Meta;
            (d as unknown as { uniforms: unknown }).uniforms = uniforms(m, (now - m.start) / 1000);
          }
        });
      }
    } finally {
      this.busy = false;
    }
  }

  async clearAll() {
    const local = await OBR.scene.local.getItems((i) => !!meta(i));
    if (local.length) await OBR.scene.local.deleteItems(local.map((i) => i.id));
  }
}
