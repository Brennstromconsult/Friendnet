import { z } from "zod";

/*
 * Everything the profile customization system accepts is defined here.
 * Security invariant (deployment guide §Phase 4): theme JSON is validated
 * server-side — hex colors and whitelisted values only — and mapped onto
 * fixed CSS rules. User input NEVER becomes raw CSS or HTML.
 */

/* ---------------- classic info fields (Profile.fields JSON) ---------------- */

export const RELATIONSHIP_LABELS: Record<string, string> = {
  single: "Single",
  in_a_relationship: "In a Relationship",
  engaged: "Engaged",
  married: "Married",
  its_complicated: "It's Complicated",
};

const short = z.string().trim().max(100, "Keep short fields under 100 characters.");
const medium = z.string().trim().max(500, "Keep list fields under 500 characters.");
const long = z.string().trim().max(2000, "Keep long fields under 2000 characters.");

export const fieldsSchema = z.object({
  hometown: short.default(""),
  birthday: short.default(""),
  relationship: z
    .enum(["", "single", "in_a_relationship", "engaged", "married", "its_complicated"])
    .default(""),
  political: short.default(""),
  religious: short.default(""),
  imHandle: short.default(""),
  education: medium.default(""),
  work: medium.default(""),
  activities: medium.default(""),
  interests: medium.default(""),
  music: medium.default(""),
  movies: medium.default(""),
  tv: medium.default(""),
  books: medium.default(""),
  quotes: long.default(""),
  aboutMe: long.default(""),
});
export type ProfileFields = z.infer<typeof fieldsSchema>;

/** Tolerant read of the DB JSON — we only ever store validated data, so a
 *  failure means the schema evolved; fall back to defaults rather than crash. */
export function parseFields(raw: unknown): ProfileFields {
  const r = fieldsSchema.safeParse(raw ?? {});
  return r.success ? r.data : fieldsSchema.parse({});
}

/* ---------------- theme (Profile.theme JSON) ---------------- */

export const FONT_STACKS: Record<string, string> = {
  tahoma: 'Tahoma, "Lucida Grande", sans-serif',
  verdana: "Verdana, Geneva, sans-serif",
  georgia: 'Georgia, "Times New Roman", serif',
  courier: '"Courier New", Courier, monospace',
  comic: '"Comic Sans MS", "Comic Sans", cursive',
};
export const FONT_LABELS: Record<string, string> = {
  tahoma: "Tahoma (the classic)",
  verdana: "Verdana",
  georgia: "Georgia",
  courier: "Courier",
  comic: "Comic Sans",
};

/** Tile patterns shipped in public/css/patterns.css as .pattern-<key>. */
export const PATTERN_KEYS = [
  "dots",
  "grid",
  "stripes_diag",
  "stripes_h",
  "stripes_v",
  "checker",
  "plus",
  "zigzag",
  "waves",
  "circles",
  "rings",
  "diamonds",
  "triangles",
  "bricks",
  "hearts",
  "stars",
  "crosshatch",
  "scales",
  "honeycomb",
  "confetti",
] as const;

const hex = z
  .string()
  .regex(/^#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/, "Colors must be hex like #3b5998.")
  .transform((v) => {
    // normalize #abc -> #aabbcc so <input type="color"> can render the value
    if (v.length === 4) return `#${v[1]}${v[1]}${v[2]}${v[2]}${v[3]}${v[3]}`.toLowerCase();
    return v.toLowerCase();
  });

export const DEFAULT_COLORS = {
  pageBg: "#ffffff",
  headerBg: "#2563eb",
  headerText: "#ffffff",
  boxBg: "#ffffff",
  boxHeaderBg: "#f7f8fa",
  boxHeaderText: "#131720",
  sidebarBg: "#ffffff",
  border: "#e4e8ee",
  link: "#2563eb",
  text: "#131720",
};
export type ThemeColors = typeof DEFAULT_COLORS;

const colorsSchema = z.object(
  Object.fromEntries(
    Object.entries(DEFAULT_COLORS).map(([k, v]) => [k, hex.default(v)])
  ) as { [K in keyof ThemeColors]: z.ZodDefault<typeof hex> }
);

const customBoxSchema = z.object({
  id: z.enum(["c1", "c2", "c3", "c4", "c5"]),
  title: z.string().trim().min(1).max(50, "Custom box titles: 50 characters max."),
  body: z.string().trim().min(1).max(2000, "Custom box text: 2000 characters max."),
});
export type CustomBox = z.infer<typeof customBoxSchema>;

export const themeSchema = z.object({
  colors: colorsSchema.default({}),
  pattern: z.enum(["none", "image", ...PATTERN_KEYS]).default("none"),
  bgMode: z.enum(["tile", "stretch", "fixed"]).default("tile"),
  font: z.enum(["tahoma", "verdana", "georgia", "courier", "comic"]).default("tahoma"),
  fontSize: z.coerce.number().int().min(9).max(16).default(11),
  layout: z.enum(["one", "two"]).default("two"),
  boxOrder: z.array(z.string().max(20)).max(15).default([]),
  hiddenBoxes: z.array(z.string().max(20)).max(15).default([]),
  customBoxes: z.array(customBoxSchema).max(5).default([]),
  statusThirdPerson: z.boolean().default(true),
  songTitle: z.string().trim().max(100).default(""),
  // Server-managed upload paths — set only by the upload routes, never
  // accepted from form input.
  bgImagePath: z.string().max(300).optional(),
  bannerPath: z.string().max(300).optional(),
  songPath: z.string().max(300).optional(),
  // Which AUTO PROFILE template is currently applied (if any) — lets the next
  // roll pick a different one. Set only by the auto-profile route.
  autoId: z.string().max(40).optional(),
});
export type ProfileTheme = z.infer<typeof themeSchema>;

export function parseTheme(raw: unknown): ProfileTheme {
  const r = themeSchema.safeParse(raw ?? {});
  return r.success ? r.data : themeSchema.parse({});
}

/* ---------------- boxes ---------------- */

export type BoxDef = { key: string; title: string };

export const INFO_BOX_DEFS: BoxDef[] = [
  { key: "basic", title: "Basic Information" },
  { key: "contact", title: "Contact Information" },
  { key: "eduwork", title: "Education and Work" },
  { key: "interests", title: "Activities and Interests" },
  { key: "favorites", title: "Favorites" },
  { key: "about", title: "About Me" },
];

/** All boxes (built-in + this profile's custom ones) in the user's order. */
export function allBoxes(theme: ProfileTheme): BoxDef[] {
  const defs = [
    ...INFO_BOX_DEFS,
    ...theme.customBoxes.map((b) => ({ key: `custom:${b.id}`, title: b.title })),
  ];
  const rank = new Map(theme.boxOrder.map((k, i) => [k, i]));
  return defs
    .map((d, i) => ({ d, r: rank.has(d.key) ? rank.get(d.key)! : 1000 + i }))
    .sort((a, b) => a.r - b.r)
    .map((x) => x.d);
}

export function boxHasContent(key: string, fields: ProfileFields, theme: ProfileTheme): boolean {
  switch (key) {
    case "basic":
      return !!(
        fields.hometown ||
        fields.birthday ||
        fields.relationship ||
        fields.political ||
        fields.religious
      );
    case "contact":
      return !!fields.imHandle;
    case "eduwork":
      return !!(fields.education || fields.work);
    case "interests":
      return !!(fields.activities || fields.interests);
    case "favorites":
      return !!(fields.music || fields.movies || fields.tv || fields.books);
    case "about":
      return !!(fields.aboutMe || fields.quotes);
    default:
      return theme.customBoxes.some((b) => `custom:${b.id}` === key && !!b.body);
  }
}

/* ---------------- theme -> CSS ---------------- */

/**
 * Builds the per-profile <style> block. Every interpolated value has passed
 * the schema above (normalized hex colors / whitelisted enum values), so the
 * output cannot contain user-controlled CSS.
 */
export function themeCss(theme: ProfileTheme): string {
  const c = theme.colors;
  return [
    `.pf { font-family: ${FONT_STACKS[theme.font]}; font-size: ${theme.fontSize}px; color: ${c.text}; }`,
    `.pf a { color: ${c.link}; }`,
    // .navlist li a (sidebar friends list) sets its own color via the global
    // --text var at higher specificity than .pf a — restate it here with the
    // profile's link color so it stays legible on dark custom themes.
    `.pf .navlist li a { color: ${c.link}; }`,
    `.pf .box { background: ${c.boxBg}; border-color: ${c.border}; }`,
    `.pf .box-header { background: ${c.boxHeaderBg}; color: ${c.boxHeaderText}; border-color: ${c.border}; }`,
    `.pf .box-header a { color: ${c.boxHeaderText}; }`,
    `.pf-head { background: ${c.headerBg}; color: ${c.headerText}; border-color: ${c.border}; }`,
    `.pf-head a, .pf-head .linkbtn { color: ${c.headerText}; }`,
    `.pf .pf-side .box { background: ${c.sidebarBg}; }`,
    `.pf .pf-tabs a { border-color: ${c.border}; color: ${c.link}; }`,
    `.pf .pf-tabs a.active { background: ${c.headerBg}; color: ${c.headerText}; border-color: ${c.headerBg}; }`,
  ].join("\n");
}

/** Inline style for <body> on the profile page (page background + image). */
export function bodyBackground(theme: ProfileTheme): string {
  const parts = [`background-color: ${theme.colors.pageBg}`];
  if (theme.pattern === "image" && theme.bgImagePath) {
    parts.push(`background-image: url('${theme.bgImagePath}')`);
    if (theme.bgMode === "stretch") {
      parts.push("background-size: cover", "background-attachment: fixed", "background-position: center", "background-repeat: no-repeat");
    } else if (theme.bgMode === "fixed") {
      parts.push("background-repeat: repeat", "background-attachment: fixed");
    } else {
      parts.push("background-repeat: repeat");
    }
  }
  return parts.join("; ");
}

/** body class for tile patterns (defined in patterns.css). */
export function bodyPatternClass(theme: ProfileTheme): string {
  return theme.pattern !== "none" && theme.pattern !== "image" ? `pattern-${theme.pattern}` : "";
}
