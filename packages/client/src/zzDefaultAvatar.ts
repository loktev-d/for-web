import { User } from "stoat.js";

/**
 * zz: default avatars are DiceBear identicons now (Caddy redirects
 * /api/users/<id>/default_avatar to api.dicebear.com). The backend used to
 * serve the old ones as `immutable` for a year, so clients would keep showing
 * them from cache; a new query string gives them a fresh cache key.
 * Bump the version if the default avatar style changes again.
 */
const DEFAULT_AVATAR_VERSION = "2";

const original = Object.getOwnPropertyDescriptor(
  User.prototype,
  "defaultAvatarURL",
)?.get;

if (original) {
  Object.defineProperty(User.prototype, "defaultAvatarURL", {
    configurable: true,
    get(this: User) {
      return `${original.call(this)}?v=${DEFAULT_AVATAR_VERSION}`;
    },
  });
}
