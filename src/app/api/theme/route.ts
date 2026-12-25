import { NextResponse, connection } from "next/server";
import { serviceClient } from "@/lib/admin-api";
import { resolveThemeConfig, themeById } from "@/lib/themes";

/**
 * GET /api/theme — active website theme preset (2026-12-25).
 * Public, tiny, CDN-cached 30s with stale-while-revalidate so a
 * switch lands within half a minute without touching baked static
 * HTML. Falls back to the default preset on any read failure.
 */
export async function GET() {
  await connection();
  let preset = themeById(null);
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
      version = cfg.version;
      primary = cfg.primary;
      toggleEnabled = cfg.toggleEnabled;
    }
  } catch {
    // Default theme stands.
  }
  return NextResponse.json(
    { preset: preset.id, name: preset.name, version, primary, toggleEnabled, vars: preset.vars },
    {
      headers: {
        "Cache-Control": "public, s-maxage=30, stale-while-revalidate=300",
      },
    }
  );
}
