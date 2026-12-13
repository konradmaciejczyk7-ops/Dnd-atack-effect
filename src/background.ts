import OBR from "@owlbear-rodeo/sdk";
import { Effects } from "./effects";
import { DEFAULT_STATE, IMPACT, NS, STATE_KEY, type ImpactMsg, type State } from "./shared";

const ICON = new URL("icon.svg", location.href).href;

OBR.onReady(async () => {
  const me = await OBR.player.getId();
  const fx = new Effects(me);

  fx.syncState();
  OBR.scene.onMetadataChange(() => fx.syncState());
  OBR.scene.onReadyChange((ready) => { if (ready) fx.syncState(); });
  OBR.broadcast.onMessage(IMPACT, (e) => fx.impact(e.data as ImpactMsg));
  // Zmiana "ogranicz efekty" w panelu: przeliczenie silY od razu.
  OBR.broadcast.onMessage(NS + "/resync", () => fx.syncState());

  // GM: prawy przycisk na tokenie -> uderzenie w tym miejscu.
  OBR.contextMenu.create({
    id: NS + "/impact-menu",
    icons: [{ icon: ICON, label: "Efekt: uderzenie", filter: { roles: ["GM"], max: 1 } }],
    onClick: async (context) => {
      const item = context.items[0];
      if (!item) return;
      const st = ((await OBR.scene.getMetadata())[STATE_KEY] as State | undefined) ?? DEFAULT_STATE;
      const msg: ImpactMsg = { center: item.position, strength: st.strength, targets: st.targets };
      OBR.broadcast.sendMessage(IMPACT, msg, { destination: "ALL" });
    },
  });
});
