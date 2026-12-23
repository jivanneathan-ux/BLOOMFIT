import { ThemeSync } from "./theme-sync";
import { Avatar } from "@/components/shared/avatar";
import { getViewerQuietly } from "@/lib/auth/viewer";
import { getAvatarUrl } from "@/lib/data/progress";
import { themeSchema } from "@/lib/validation/schemas";

export async function AccountTheme() {
  const viewer = await getViewerQuietly();
  if (!viewer) return null;
  return <ThemeSync theme={themeSchema.catch("light").parse(viewer.profile.theme)} />;
}

export async function SidebarAccount() {
  const viewer = await getViewerQuietly();
  if (!viewer) return null;
  const url = await getAvatarUrl(viewer);
  return (
    <div className="flex items-center gap-3 px-3">
      <Avatar name={viewer.profile.display_name} url={url} className="size-10 text-lg" />
      <span className="min-w-0 truncate font-semibold">{viewer.profile.display_name}</span>
    </div>
  );
}
