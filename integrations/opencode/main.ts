import plugin from "@opencode/plugin";
import ui from "@opencode/ui";
import scene from "./scene.ts";

type Scene = { embed?: string; failed?: boolean };

export default plugin.defineWindow((ctx) => {
  const embeds = ctx.GetService("Embeds");
  const layout = ctx.GetService("Layout");
  const i18n = ctx.GetService("I18n");
  const changed = ctx.CreateSignal();
  const scenes = new Map<string, Scene>();

  ctx.Disposing.Connect(() => scenes.clear());

  ctx.AddCommand({
    id: "open",
    title: "Aurora",
    requiresSession: true,
    slash: { name: "aurora" },
    run: () => layout.OpenPanel("scene"),
  });

  ctx.AddPanel({
    id: "scene",
    title: "Aurora",
    wide: true,
    transient: true,
    mobile: { title: "Aurora", kind: "tab", order: 60 },
    onFocus: async ({ sessionId }) => {
      if (scenes.has(sessionId)) return;
      const entry: Scene = {};
      scenes.set(sessionId, entry);
      try {
        if (!embeds.Available()) throw new Error("Embed engine unavailable");
        const embed = await embeds.CreateAsync({ html: scene, title: "Aurora" });
        if (scenes.get(sessionId) !== entry) {
          embeds.Close(embed);
          return;
        }
        entry.embed = embed;
      } catch {
        entry.failed = true;
      } finally {
        changed.Fire();
      }
    },
    onClose: ({ sessionId }) => {
      const entry = scenes.get(sessionId);
      scenes.delete(sessionId);
      if (entry?.embed) embeds.Close(entry.embed);
    },
    render: (view, { sessionId }) => {
      const entry = scenes.get(sessionId);
      const status = entry?.embed ? embeds.State(entry.embed).status : undefined;
      const message = i18n.T("unavailable");
      return view.Memo("aurora-scene", `${sessionId}:${changed.Version()}:${status}:${message}`, () => {
        if (entry?.failed || status === "error" || status === "unavailable" || status === "closed") {
          return ui.text(message, { color: "text-weak", pad: 16 });
        }
        return entry?.embed
          ? ui.embed({ embed: entry.embed, label: "Aurora", w: "full", h: "full" })
          : ui.loader({});
      });
    },
  });
});
