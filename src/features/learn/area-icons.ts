import {
  AudioLines,
  BookOpen,
  Headphones,
  Layers,
  MessagesSquare,
  PenLine,
  SpellCheck,
  type LucideIcon,
} from "lucide-react";

import type { LearnAreaKey } from "@/domain/learn";

export const AREA_ICONS: Record<LearnAreaKey | "vocabulary", LucideIcon> = {
  speaking: MessagesSquare,
  grammar: SpellCheck,
  listening: Headphones,
  reading: BookOpen,
  writing: PenLine,
  pronunciation: AudioLines,
  vocabulary: Layers,
};
