/** ?msg= values for wall-post form feedback — never echoed raw, always mapped through this whitelist. */
export const WALL_MESSAGES: Record<string, string> = {
  wallinvalid: "Write something or attach a picture (up to 1000 characters of text).",
  wallimage: "That picture couldn't be used — check it's a jpeg, png, webp, or gif under 5 MB.",
};
