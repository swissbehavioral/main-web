import { FirstAidKitIcon, FlowerLotusIcon, UsersThreeIcon } from "@phosphor-icons/react/ssr";

// The homepage and the full approach use the same three fixed editorial slots.
const icons = [FirstAidKitIcon, FlowerLotusIcon, UsersThreeIcon];

export function PillarIcon({ index }: { index: number }) {
  const Icon = icons[index];
  return Icon ? <Icon className="pillar-icon" size={56} weight="duotone" aria-hidden /> : null;
}
