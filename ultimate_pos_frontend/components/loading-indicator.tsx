import { Loader2 } from "lucide-react";

interface LoadingIndicatorProps {
  size?: number;
  className?: string;
}

export function LoadingIndicator({ size = 24, className = "" }: LoadingIndicatorProps) {
  return (
    <div className={`flex items-center justify-center ${className}`}>
      <Loader2 className="animate-spin" size={size} />
    </div>
  );
}

export default LoadingIndicator;
