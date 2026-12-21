import plugin from "@opencode/plugin";

type TimelineEffect = { Withdraw(): void };

function rgb(hex: string) {
  return [1, 3, 5].map((offset) => parseInt(hex.slice(offset, offset + 2), 16) / 255);
}

export default plugin.defineWindow((ctx) => {
  const app = ctx.GetService("App");
  const shaders = ctx.GetService("Shaders");
  const theme = ctx.GetService("Theme");
  const store = ctx.GetService("Store");
  const i18n = ctx.GetService("I18n");
  const enabled = store.Value("enabled", true);
  const shader = shaders.Load("timeline.wgsl");
  if (!shader) return;

  let effect: TimelineEffect | undefined;
  function apply() {
    effect?.Withdraw();
    effect = undefined;
    if (enabled.Get() && theme.IsDark()) {
      effect = shaders.SetWindowShader("timeline", {
        shader,
        clock: !app.ReducedMotion(),
        uniforms: rgb(theme.Resolve("bg-base")),
      });
    }
  }

  enabled.Changed.Connect(apply);
  theme.Changed.Connect(apply);
  app.ReducedMotionChanged.Connect(apply);

  ctx.AddCommand({
    id: "toggle",
    title: i18n.T("toggle"),
    slash: { name: "aurora-background" },
    run: () => enabled.Set(!enabled.Get()),
  });
  apply();
});
