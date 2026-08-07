import { Prisma, Profile } from "@prisma/client";
import { Request, Response, Router } from "express";
import { z } from "zod";
import { prisma } from "../db";
import { ah } from "../middleware/asyncHandler";
import { requireAuth } from "../middleware/auth";
import {
  allBoxes,
  CustomBox,
  fieldsSchema,
  INFO_BOX_DEFS,
  parseFields,
  parseTheme,
  ProfileTheme,
  themeSchema,
} from "../services/profileTheme";
import {
  deleteUpload,
  imageUpload,
  saveImage,
  saveSong,
  songUpload,
  UploadError,
} from "../services/uploads";
import { pickAutoProfile } from "../services/autoProfiles";

const router = Router();

router.use(requireAuth);

const SAVED_MESSAGES: Record<string, string> = {
  identity: "Name and status saved.",
  info: "Profile info saved.",
  theme: "Theme saved.",
  boxes: "Boxes saved.",
  avatar: "Profile picture updated.",
  banner: "Banner updated.",
  background: "Background image updated.",
  song: "Profile song updated.",
  removed: "Removed.",
};

async function myProfile(req: Request): Promise<Profile> {
  const profile = await prisma.profile.findUnique({ where: { userId: req.currentUser!.id } });
  if (!profile) throw new Error(`profile missing for user ${req.currentUser!.id}`);
  return profile;
}

async function saveTheme(profileId: number, theme: ProfileTheme): Promise<void> {
  await prisma.profile.update({
    where: { id: profileId },
    data: { theme: theme as Prisma.InputJsonValue },
  });
}

function renderEdit(
  res: Response,
  profile: Profile,
  opts: { errors?: string[]; saved?: string } = {}
) {
  const theme = parseTheme(profile.theme);
  res.status(opts.errors?.length ? 400 : 200).render("profile-edit", {
    profile,
    fields: parseFields(profile.fields),
    theme,
    boxes: allBoxes(theme),
    errors: opts.errors ?? [],
    saved: opts.saved ?? null,
  });
}

router.get(
  "/profile/edit",
  ah(async (req, res) => {
    renderEdit(res, await myProfile(req), {
      saved: SAVED_MESSAGES[String(req.query.saved ?? "")],
    });
  })
);

/* ---------------- name + status ---------------- */

const identitySchema = z.object({
  displayName: z.string().trim().min(1, "Display name is required.").max(50),
  statusText: z.string().trim().max(150, "Status: 150 characters max.").default(""),
  statusThirdPerson: z.boolean(),
});

router.post(
  "/profile/edit/identity",
  ah(async (req, res) => {
    const profile = await myProfile(req);
    const parsed = identitySchema.safeParse({
      displayName: req.body.displayName,
      statusText: String(req.body.statusText ?? "").replace(/\s+/g, " "),
      statusThirdPerson: req.body.statusThirdPerson === "on",
    });
    if (!parsed.success) {
      return renderEdit(res, profile, { errors: parsed.error.issues.map((i) => i.message) });
    }
    const theme = parseTheme(profile.theme);
    theme.statusThirdPerson = parsed.data.statusThirdPerson;
    await prisma.profile.update({
      where: { id: profile.id },
      data: {
        displayName: parsed.data.displayName,
        statusText: parsed.data.statusText,
        theme: theme as Prisma.InputJsonValue,
      },
    });
    res.redirect("/profile/edit?saved=identity");
  })
);

/* ---------------- AUTO PROFILE ---------------- */
// Nukes everything on the profile EXCEPT the display name and rolls one of the
// 20 templates (never the one currently applied). Destructive by design — the
// edit-page button guards it with a confirm() dialog (public/js/auto-profile.js).
router.post(
  "/profile/auto",
  ah(async (req, res) => {
    const profile = await myProfile(req);
    const current = parseTheme(profile.theme);
    const pick = pickAutoProfile(current.autoId);

    // Discard any uploaded assets the old profile had — "delete all your info".
    await deleteUpload(profile.avatarPath);
    await deleteUpload(current.bannerPath);
    await deleteUpload(current.bgImagePath);
    await deleteUpload(current.songPath);

    // Re-parse through the real schemas so a template can't store anything the
    // rest of the app wouldn't accept.
    const theme = themeSchema.parse({ ...pick.theme, autoId: pick.id });
    const fields = fieldsSchema.parse(pick.fields);

    await prisma.profile.update({
      where: { id: profile.id },
      data: {
        // displayName intentionally left untouched — the one constant.
        statusText: pick.statusText,
        avatarPath: null,
        theme: theme as Prisma.InputJsonValue,
        fields: fields as Prisma.InputJsonValue,
      },
    });
    res.redirect(`/profile/${encodeURIComponent(req.currentUser!.username)}`);
  })
);

/* ---------------- classic info fields ---------------- */

router.post(
  "/profile/edit/info",
  ah(async (req, res) => {
    const profile = await myProfile(req);
    const candidate = Object.fromEntries(
      Object.keys(fieldsSchema.shape).map((k) => [k, String(req.body[k] ?? "")])
    );
    const parsed = fieldsSchema.safeParse(candidate);
    if (!parsed.success) {
      return renderEdit(res, profile, { errors: parsed.error.issues.map((i) => i.message) });
    }
    await prisma.profile.update({
      where: { id: profile.id },
      data: { fields: parsed.data as Prisma.InputJsonValue },
    });
    res.redirect("/profile/edit?saved=info");
  })
);

/* ---------------- theme (colors, pattern, font, layout) ---------------- */

router.post(
  "/profile/edit/theme",
  ah(async (req, res) => {
    const profile = await myProfile(req);
    const theme = parseTheme(profile.theme);
    const parsed = themeSchema.safeParse({
      ...theme,
      colors: Object.fromEntries(
        Object.keys(theme.colors).map((k) => [k, String(req.body[`color_${k}`] ?? "")])
      ),
      pattern: String(req.body.pattern ?? "none"),
      bgMode: String(req.body.bgMode ?? "tile"),
      font: String(req.body.font ?? "tahoma"),
      fontSize: String(req.body.fontSize ?? "11"),
      layout: String(req.body.layout ?? "two"),
    });
    if (!parsed.success) {
      return renderEdit(res, profile, { errors: parsed.error.issues.map((i) => i.message) });
    }
    // "use my uploaded image" only makes sense if one exists
    if (parsed.data.pattern === "image" && !parsed.data.bgImagePath) parsed.data.pattern = "none";
    await saveTheme(profile.id, parsed.data);
    res.redirect("/profile/edit?saved=theme");
  })
);

/* ---------------- boxes: order, visibility, custom boxes ---------------- */

router.post(
  "/profile/edit/boxes",
  ah(async (req, res) => {
    const profile = await myProfile(req);
    const theme = parseTheme(profile.theme);
    const errors: string[] = [];

    // Custom boxes: five fixed slots; a slot exists when both title and body
    // are non-empty.
    const customBoxes: CustomBox[] = [];
    for (const id of ["c1", "c2", "c3", "c4", "c5"] as const) {
      const title = String(req.body[`custom_title_${id}`] ?? "").trim();
      const body = String(req.body[`custom_body_${id}`] ?? "").trim();
      if (!title && !body) continue;
      if (!title || !body) {
        errors.push("Custom boxes need both a title and some text.");
        continue;
      }
      if (title.length > 50) errors.push("Custom box titles: 50 characters max.");
      else if (body.length > 2000) errors.push("Custom box text: 2000 characters max.");
      else customBoxes.push({ id, title, body });
    }
    if (errors.length) return renderEdit(res, profile, { errors });

    // Order: number inputs named order_<key>; visibility: show_<key> checkboxes.
    const validKeys = new Set([
      ...INFO_BOX_DEFS.map((b) => b.key),
      ...customBoxes.map((b) => `custom:${b.id}`),
    ]);
    const ordered = [...validKeys]
      .map((key) => ({ key, n: Number(req.body[`order_${key}`] ?? 1000) }))
      .sort((a, b) => a.n - b.n)
      .map((x) => x.key);
    // The rendered form only has a show_<key> checkbox for boxes that already
    // existed when the page loaded — a custom box typed in during this same
    // submission has no checkbox at all, which is indistinguishable from an
    // unchecked one. Only treat a missing show_<key> as "hidden" for keys the
    // form actually knew about; brand-new boxes default to visible.
    const knownBoxes = new Set(String(req.body.knownBoxes ?? "").split(",").filter(Boolean));
    const hidden = [...validKeys].filter(
      (key) => knownBoxes.has(key) && req.body[`show_${key}`] !== "on"
    );

    theme.customBoxes = customBoxes;
    theme.boxOrder = ordered;
    theme.hiddenBoxes = hidden;
    await saveTheme(profile.id, theme);
    res.redirect("/profile/edit?saved=boxes");
  })
);

/* ---------------- uploads ---------------- */
// Multipart forms carry the CSRF token in the query string (the body isn't
// parsed until multer runs, after the global csrf check).

router.post(
  "/profile/edit/avatar",
  imageUpload.single("file"),
  ah(async (req, res) => {
    const profile = await myProfile(req);
    try {
      const newPath = await saveImage(req.file?.buffer, "avatar");
      await deleteUpload(profile.avatarPath);
      await prisma.profile.update({ where: { id: profile.id }, data: { avatarPath: newPath } });
      res.redirect("/profile/edit?saved=avatar");
    } catch (err) {
      if (err instanceof UploadError) return renderEdit(res, profile, { errors: [err.message] });
      throw err;
    }
  })
);

router.post(
  "/profile/edit/banner",
  imageUpload.single("file"),
  ah(async (req, res) => {
    const profile = await myProfile(req);
    const theme = parseTheme(profile.theme);
    try {
      const newPath = await saveImage(req.file?.buffer, "banner");
      await deleteUpload(theme.bannerPath);
      theme.bannerPath = newPath;
      await saveTheme(profile.id, theme);
      res.redirect("/profile/edit?saved=banner");
    } catch (err) {
      if (err instanceof UploadError) return renderEdit(res, profile, { errors: [err.message] });
      throw err;
    }
  })
);

router.post(
  "/profile/edit/background",
  imageUpload.single("file"),
  ah(async (req, res) => {
    const profile = await myProfile(req);
    const theme = parseTheme(profile.theme);
    try {
      const newPath = await saveImage(req.file?.buffer, "background");
      await deleteUpload(theme.bgImagePath);
      theme.bgImagePath = newPath;
      theme.pattern = "image"; // uploading implies "use it"
      await saveTheme(profile.id, theme);
      res.redirect("/profile/edit?saved=background");
    } catch (err) {
      if (err instanceof UploadError) return renderEdit(res, profile, { errors: [err.message] });
      throw err;
    }
  })
);

router.post(
  "/profile/edit/song",
  songUpload.single("file"),
  ah(async (req, res) => {
    const profile = await myProfile(req);
    const theme = parseTheme(profile.theme);
    const title = String(req.body.songTitle ?? "").trim();
    if (title.length > 100) {
      return renderEdit(res, profile, { errors: ["Song title: 100 characters max."] });
    }
    try {
      if (req.file) {
        const newPath = await saveSong(req.file.buffer);
        await deleteUpload(theme.songPath);
        theme.songPath = newPath;
      }
      theme.songTitle = title;
      await saveTheme(profile.id, theme);
      res.redirect("/profile/edit?saved=song");
    } catch (err) {
      if (err instanceof UploadError) return renderEdit(res, profile, { errors: [err.message] });
      throw err;
    }
  })
);

router.post(
  "/profile/edit/remove/:asset",
  ah(async (req, res) => {
    const profile = await myProfile(req);
    const theme = parseTheme(profile.theme);
    switch (req.params.asset) {
      case "avatar":
        await deleteUpload(profile.avatarPath);
        await prisma.profile.update({ where: { id: profile.id }, data: { avatarPath: null } });
        break;
      case "banner":
        await deleteUpload(theme.bannerPath);
        theme.bannerPath = undefined;
        await saveTheme(profile.id, theme);
        break;
      case "background":
        await deleteUpload(theme.bgImagePath);
        theme.bgImagePath = undefined;
        if (theme.pattern === "image") theme.pattern = "none";
        await saveTheme(profile.id, theme);
        break;
      case "song":
        await deleteUpload(theme.songPath);
        theme.songPath = undefined;
        theme.songTitle = "";
        await saveTheme(profile.id, theme);
        break;
      default:
        return res.status(404).render("notfound", {});
    }
    res.redirect("/profile/edit?saved=removed");
  })
);

export default router;
