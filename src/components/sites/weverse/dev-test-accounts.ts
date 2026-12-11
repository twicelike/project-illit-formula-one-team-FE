export interface DevTestAccountPreset {
  role: "FAN" | "ARTIST" | "ADMIN";
  label: string;
  subtitle: string;
  email: string;
  shortLabel: string;
}

export const DEV_TEST_ACCOUNTS: DevTestAccountPreset[] =
  process.env.NODE_ENV === "development"
    ? [
        {
          role: "FAN",
          label: "GLLIT_Global",
          subtitle: "User thường · ILLIT Fan",
          email: "fan@weverse.local",
          shortLabel: "Fan 1",
        },
        {
          role: "FAN",
          label: "GLLIT_Minh",
          subtitle: "User thường 2 · Test tương tác Fan",
          email: "fan2@weverse.local",
          shortLabel: "Fan 2",
        },
        {
          role: "ARTIST",
          label: "YUNAH",
          subtitle: "Artist · ILLIT",
          email: "illit.yunah@artist.weverse.local",
          shortLabel: "YUNAH",
        },
        {
          role: "ARTIST",
          label: "MINJU",
          subtitle: "Artist · ILLIT",
          email: "illit.minju@artist.weverse.local",
          shortLabel: "MINJU",
        },
        {
          role: "ARTIST",
          label: "RM",
          subtitle: "Artist · BTS",
          email: "bts.rm@artist.weverse.local",
          shortLabel: "RM",
        },
        {
          role: "ADMIN",
          label: "IllitOne Admin",
          subtitle: "Quản trị viên hệ thống",
          email: "admin@weverse.local",
          shortLabel: "Admin",
        },
      ]
    : [];

export function isDevQuickLoginEnabled(): boolean {
  if (process.env.NODE_ENV !== "development") {
    return false;
  }
  return (
    process.env.NEXT_PUBLIC_ENABLE_DEMO_LOGIN === "true" &&
    Boolean(process.env.NEXT_PUBLIC_DEMO_LOGIN_PASSWORD)
  );
}

export function getDevQuickLoginPassword(): string {
  if (process.env.NODE_ENV !== "development") {
    return "";
  }
  return process.env.NEXT_PUBLIC_DEMO_LOGIN_PASSWORD || "";
}
