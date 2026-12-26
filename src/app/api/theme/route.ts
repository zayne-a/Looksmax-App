import { NextResponse, connection } from "next/server";
import { serviceClient } from "@/lib/admin-api";
import { isThemeId, resolveThemeConfig, themeById } from "@/lib/themes";

/**
 * GET /api/theme: active complete website theme (2026-12-26).
 * Public, tiny, CDN-cached 30s with stale-while-revalidate so a
 * switch lands within half a minute without touching baked static
 * HTML. Falls back to App Theme on any read failure or removed
 * palette id.
 *
 * ?preview=<theme-id> returns that theme for admin preview only.
 * It reads no config, writes nothing, and is never cached, so a
 * preview can never leak into the live site.
 */
export async function GET(req: Request) {
  await connection();
  const preview = new URL(req.url).searchParams.get("preview");
  if (preview !== null) {
    if (!isThemeId(preview)) {
      return NextResponse.json(
        { error: "Unknown theme" },
        { status: 400, headers: { "Cache-Control": "no-store" } }
      );
    }
    const preset = themeById(preview);
    return NextResponse.json(
      {
        preset: preset.id, name: preset.name, version: 0,
        primary: "dark", toggleEnabled: true,
        vars: preset.vars, preview: true,
      },
      { headers: { "Cache-Control": "no-store" } }
    );
  }
  let preset = themeById(null);
  let previous = preset.id;
  let version = 1;
  let primary: "dark" | "light" = "dark";
  let toggleEnabled = true;
  try {
    const admin = serviceClient();
    if (admin) {
      const { data } = await Promise.race([
        admin.from("app_settings").select("value").eq("key", "site_theme").maybeSingle(),
        new Promise<never>((_, reject) =>
          setTimeout(() => reject(new Error("theme timeout")), 3000)
        ),
      ]);
      const cfg = resolveThemeConfig(data?.value ?? null);
      preset = themeById(cfg.preset);
      previous = cfg.previous;
      version = cfg.version;
      primary = cfg.primary;
      toggleEnabled = cfg.toggleEnabled;
    }
  } catch {
    // App Theme stands.
  }
  return NextResponse.json(
    { preset: preset.id, name: preset.name, previous, version, primary, toggleEnabled, vars: preset.vars },
    {
      headers: {
        "Cache-Control": "public, s-maxage=30, stale-while-revalidate=300",
      },
    }
  );
}
