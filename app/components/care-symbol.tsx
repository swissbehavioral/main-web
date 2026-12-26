import {
  BrainIcon,
  CalendarDotsIcon,
  ChatsCircleIcon,
  ClipboardTextIcon,
  ClockIcon,
  CompassIcon,
  FirstAidKitIcon,
  HandHeartIcon,
  HandshakeIcon,
  HouseLineIcon,
  PathIcon,
  PhoneCallIcon,
  PrescriptionIcon,
  QuestionIcon,
  SignpostIcon,
  SlidersHorizontalIcon,
  StethoscopeIcon,
  UserFocusIcon,
} from "@phosphor-icons/react/ssr";
import type { CareTopic } from "../data/care-topics";

// Match the purpose of each section, independent of translated or edited headings.
const symbols = {
  "substance-use": [UserFocusIcon, SignpostIcon, BrainIcon, HouseLineIcon],
  "co-occurring-conditions": [BrainIcon, ClipboardTextIcon, SlidersHorizontalIcon, HandHeartIcon],
  alcohol: [UserFocusIcon, FirstAidKitIcon],
  drugs: [PhoneCallIcon, SignpostIcon],
  anxiety: [BrainIcon, CompassIcon],
  depression: [ChatsCircleIcon, HandHeartIcon],
  trauma: [ChatsCircleIcon, ClipboardTextIcon],
  benzodiazepines: [PrescriptionIcon, ChatsCircleIcon],
  cannabis: [CalendarDotsIcon, CompassIcon],
  cocaine: [ChatsCircleIcon, PathIcon],
  fentanyl: [QuestionIcon, FirstAidKitIcon],
  heroin: [StethoscopeIcon, HandshakeIcon],
  methamphetamine: [CalendarDotsIcon, ClockIcon],
  opioids: [ClipboardTextIcon, PhoneCallIcon],
  "prescription-drugs": [PrescriptionIcon, StethoscopeIcon],
  "prescription-stimulants": [PrescriptionIcon, BrainIcon],
  "multiple-substances": [ChatsCircleIcon, SignpostIcon],
} satisfies Record<CareTopic["key"] | CareTopic["area"], typeof BrainIcon[]>;

export function CareSymbol({ topic, index }: { topic: keyof typeof symbols; index: number }) {
  const Icon = symbols[topic][index];
  return Icon ? <Icon className="care-symbol" weight="duotone" size={38} aria-hidden /> : null;
}
