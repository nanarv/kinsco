// Menu item photos get their own blob prefix, kept separate from preorder-images/ so
// each upload's origin stays obvious in storage. pruneUnusedImages() sweeps both
// prefixes and checks every place the site renders an image, so a photo is only
// deleted once nothing references it at all.
export const MENU_IMAGE_PREFIX = 'menu-images/';
