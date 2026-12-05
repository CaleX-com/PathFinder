declare module "lucide-react" {
  import * as React from "react";
  export interface LucideProps extends React.SVGProps<SVGSVGElement> {
    size?: string | number;
    strokeWidth?: string | number;
    absoluteStrokeWidth?: boolean;
  }
  export type LucideIcon = React.FC<LucideProps>;
  export const ArrowRight: LucideIcon;
  export const Bookmark: LucideIcon;
  export const Calendar: LucideIcon;
  export const CheckCircle: LucideIcon;
  export const Compass: LucideIcon;
  export const ExternalLink: LucideIcon;
  export const FileText: LucideIcon;
  export const HelpCircle: LucideIcon;
  export const AlertCircle: LucideIcon;
  export const AlertTriangle: LucideIcon;
  export const MapPin: LucideIcon;
  export const Plus: LucideIcon;
  export const Search: LucideIcon;
  export const Shield: LucideIcon;
  export const Sparkles: LucideIcon;
  export const User: LucideIcon;
  export const XCircle: LucideIcon;
  export const Archive: LucideIcon;
  export const ArrowLeft: LucideIcon;
  export const Check: LucideIcon;
  export const ChevronDown: LucideIcon;
}
