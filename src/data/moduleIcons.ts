import {
  BellRingingIcon,
  CookieIcon,
  DoorOpenIcon,
  FootprintsIcon,
  GavelIcon,
  HandWavingIcon,
  MagicWandIcon,
  MagnifyingGlassIcon,
  MegaphoneIcon,
  MicrophoneIcon,
  MusicNotesIcon,
  ShieldWarningIcon,
  TagIcon,
  TennisBallIcon,
  type Icon,
} from "@phosphor-icons/react";
import type { ModuleId } from "@/data/types";

/** one glyph per module. Phosphor's, so they match the rest of the site and kuro. */
export const MODULE_ICON: Readonly<Record<ModuleId, Icon>> = {
  guard: GavelIcon,
  watch: ShieldWarningIcon,
  trail: FootprintsIcon,
  welcome: HandWavingIcon,
  roles: TagIcon,
  tickets: DoorOpenIcon,
  levels: CookieIcon,
  play: TennisBallIcon,
  howl: MegaphoneIcon,
  feeds: BellRingingIcon,
  music: MusicNotesIcon,
  voice: MicrophoneIcon,
  tricks: MagicWandIcon,
  utility: MagnifyingGlassIcon,
};
