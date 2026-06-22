/**
 * AppIcon — the single source of truth for iconography across Sakina.
 *
 * Replaces the old emoji glyphs with Lucide vector icons: thin, uniform line
 * weight (strokeWidth 1.75), so every icon reads as one consistent, premium
 * set instead of the mixed-platform look of system emoji.
 *
 * Usage:
 *   <AppIcon name="qibla" size={22} color={colors.teal.bright} />
 *
 * Add new glyphs by importing the Lucide component and adding one registry
 * entry — never reintroduce an emoji in the UI.
 */

import {
  BarChart3,
  Bell,
  BellOff,
  BookOpen,
  Bookmark,
  Box,
  CalendarDays,
  Check,
  ChevronLeft,
  ChevronRight,
  CircleDot,
  Clock,
  Cloud,
  Coins,
  Compass,
  Download,
  Eye,
  Flame,
  HandHeart,
  Hash,
  Home,
  Languages,
  Link2,
  MapPin,
  Moon,
  MoreHorizontal,
  Play,
  RotateCcw,
  Search,
  Settings,
  Share2,
  Signal,
  Smartphone,
  Sparkles,
  Star,
  Sun,
  Sunrise,
  Sunset,
  Target,
  Trash2,
  TrendingUp,
  User,
  Users,
  Wallet,
  WifiOff,
  X,
  type LucideIcon,
} from 'lucide-react-native';

// ─── Registry ────────────────────────────────────────────────────────────────
// Semantic name → Lucide component. Keep names domain-meaningful (what it
// represents), not visual (what it looks like), so swaps stay localized here.

const REGISTRY = {
  // Navigation / features
  home:       Home,
  quran:      BookOpen,
  adhkar:     HandHeart,
  tasbih:     CircleDot,
  qibla:      Compass,
  tracker:    BarChart3,
  calendar:   CalendarDays,
  zakat:      Wallet,
  settings:   Settings,
  more:       MoreHorizontal,
  language:   Languages,
  downloads:  Download,
  profile:    User,

  // Prayer / Islamic
  kaaba:        Box,        // the Kaaba cube
  congregation: Users,      // jamaa — group prayer
  mosque:       Users,

  // Status / actions
  check:     Check,
  close:     X,
  clock:     Clock,
  location:  MapPin,
  search:    Search,
  share:     Share2,
  bookmark:  Bookmark,
  link:      Link2,
  streak:    Flame,
  bell:      Bell,
  bellOff:   BellOff,
  eye:       Eye,
  trash:     Trash2,
  signal:    Signal,
  phone:     Smartphone,
  cloud:     Cloud,
  offline:   WifiOff,
  back:      ChevronLeft,
  forward:   ChevronRight,
  count:     Hash,
  reset:     RotateCcw,
  play:      Play,

  // Time of day / nature
  sunrise:   Sunrise,
  sunset:    Sunset,
  sun:       Sun,
  moon:      Moon,
  star:      Star,

  // Achievements / progress
  trophy:    Target,
  trending:  TrendingUp,
  sparkle:   Sparkles,
  reading:   BookOpen,
  money:     Coins,
} satisfies Record<string, LucideIcon>;

export type IconName = keyof typeof REGISTRY;

export interface AppIconProps {
  name:         IconName;
  size?:        number;
  color?:       string;
  strokeWidth?: number;
  /** Opacity passed through to the SVG (used for inactive tab states). */
  opacity?:     number;
  fill?:        string;
}

export function AppIcon({
  name,
  size = 22,
  color = '#E8F4F4',
  strokeWidth = 1.75,
  opacity,
  fill = 'none',
}: AppIconProps) {
  const Glyph = REGISTRY[name];
  return <Glyph size={size} color={color} strokeWidth={strokeWidth} opacity={opacity} fill={fill} />;
}
