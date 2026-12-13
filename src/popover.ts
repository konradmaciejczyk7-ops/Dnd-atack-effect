import OBR from "@owlbear-rodeo/sdk";
import { CONTINUOUS, DEFAULT_STATE, IMPACT, NS, REDUCE_KEY, STATE_KEY, type ImpactMsg, type State } from "./shared";

const $ = <T extends HTMLElement = HTMLInputElement>(id: string) => document.getElementById(id) as T;
let state: State = structuredClone(DEFAULT_STATE);

const readState = async () => {
  state = { ...structuredClone(DEFAULT_STATE), ...(((await OBR.scene.getMetadata())[STATE_KEY] as State | undefined) ?? {}) };
};
const save = () => OBR.scene.setMetadata({ [STATE_KEY]: state });

async function renderPlayers(me: string) {
  const players = await OBR.party.getPlayers();
  const list = [{ id: me, name: "ja (GM)" }, ...players.map((p) => ({ id: p.id, name: p.name }))];
  const box = $("players");
  box.innerHTML = "";
  for (const p of list) {
    const l = document.createElement("label");
    const c = document.createElement("input");
    c.type = "checkbox";
    c.checked = state.targets.ids.includes(p.id);
    c.disabled = state.targets.all;
    c.onchange = () => {
      const ids = new Set(state.targets.ids);
      if (c.checked) ids.add(p.id); else ids.delete(p.id);
      state.targets.ids = [...ids];
      save();
    };
    l.append(c, " " + p.name);
    box.append(l);
  }
}

function renderToggles() {
  const box = $("toggles");
  box.innerHTML = "";
  for (const c of CONTINUOUS) {
    const b = document.createElement("button");
    const on = !!state.on[c.id];
    b.textContent = `${c.label}: ${on ? "włączone" : "wyłączone"}`;
    b.className = on ? "on" : "";
    b.onclick = () => { state.on[c.id] = !on; save(); renderToggles(); };
    box.append(b);
  }
}

OBR.onReady(async () => {
  // Ustawienie gracza (w tej przegladarce).
  try { $("reduce").checked = localStorage.getItem(REDUCE_KEY) === "1"; } catch { /* brak localStorage */ }
  $("reduce").onchange = () => {
    try { localStorage.setItem(REDUCE_KEY, $("reduce").checked ? "1" : "0"); } catch { /* brak localStorage */ }
    OBR.broadcast.sendMessage(NS + "/resync", {}, { destination: "LOCAL" });
  };

  if ((await OBR.player.getRole()) !== "GM") return;
  $("gm").style.display = "block";
  const me = await OBR.player.getId();

  const refresh = async () => {
    await readState();
    $("all").checked = state.targets.all;
    $("strength").value = String(state.strength);
    $("strengthVal").textContent = state.strength.toFixed(1);
    await renderPlayers(me);
    renderToggles();
  };
  await refresh();
  OBR.scene.onMetadataChange(() => refresh());
  OBR.party.onChange(() => renderPlayers(me));

  $("all").onchange = () => { state.targets.all = $("all").checked; save(); };
  $("strength").oninput = () => { $("strengthVal").textContent = Number($("strength").value).toFixed(1); };
  $("strength").onchange = () => { state.strength = Number($("strength").value); save(); };

  const impact = (center: ImpactMsg["center"]) =>
    OBR.broadcast.sendMessage(IMPACT, { center, strength: state.strength, targets: state.targets } satisfies ImpactMsg, { destination: "ALL" });
  $("impactScreen").onclick = () => impact(null);
  $("impactToken").onclick = async () => {
    const sel = await OBR.player.getSelection();
    const [item] = sel?.length ? await OBR.scene.items.getItems([sel[0]]) : [];
    if (!item) { OBR.notification.show("Zaznacz token na mapie."); return; }
    impact(item.position);
  };
  $("off").onclick = () => { state.on = {}; save(); renderToggles(); };
});
