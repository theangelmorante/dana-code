export { buildMainNavigation } from "./config";
export type { NavIconName } from "./icon-names";
export type { NavGroup, NavItem, NavLink } from "./types";
export { isNavGroup, isNavLink } from "./types";
export {
  flattenNavLinks,
  groupHasActiveChild,
  isHrefActive,
  isLinkActive,
} from "./utils";
