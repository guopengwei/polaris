/** R2 authority comes from the immutable user ID, never profile metadata. */
export function ownedAvatarKey(
  ownerId: string,
  image: string | null | undefined,
): string | null {
  if (!image || !/^[a-zA-Z0-9_-]+$/.test(ownerId)) return null;
  const key = image.split("?", 1)[0];
  return ["png", "jpeg", "jpg", "webp"].some(
    (extension) => key === `user-avatar/${ownerId}.${extension}`,
  )
    ? (key ?? null)
    : null;
}

export function avatarOwnerId(key: string): string | null {
  return (
    /^user-avatar\/([a-zA-Z0-9_-]+)\.(?:png|jpe?g|webp)$/.exec(key)?.[1] ?? null
  );
}
