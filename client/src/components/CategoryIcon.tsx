import {
  AlarmClock,
  BedDouble,
  BookOpen,
  Compass,
  DoorOpen,
  Droplets,
  Flower2,
  Heart,
  Home,
  Landmark,
  CloudRain,
  Plane,
  Shirt,
  Sparkles,
  Stethoscope,
  Sunrise,
  Sunset,
  Users,
  Utensils,
  Moon,
  type LucideIcon,
} from "lucide-react";

const ICONS: Record<string, LucideIcon> = {
  sunrise: Sunrise,
  sunset: Sunset,
  bed: BedDouble,
  alarm: AlarmClock,
  prayer: Moon,
  mosque: Landmark,
  drops: Droplets,
  compass: Compass,
  book: BookOpen,
  sparkles: Sparkles,
  home: Home,
  shirt: Shirt,
  door: DoorOpen,
  food: Utensils,
  plane: Plane,
  users: Users,
  heart: Heart,
  health: Stethoscope,
  rain: CloudRain,
  flower: Flower2,
};

export default function CategoryIcon({ name, className }: { name: string; className?: string }) {
  const Icon = ICONS[name] ?? Sparkles;
  return <Icon className={className} aria-hidden="true" />;
}
