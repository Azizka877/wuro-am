"use client";

import { Slider } from "@/components/ui/slider";
import { cn } from "@/lib/utils";

interface RangeSliderProps {
  min: number;
  max: number;
  step?: number;
  value: [number, number];
  onValueChange: (value: [number, number]) => void;
  label?: string;
  formatValue?: (v: number) => string;
  className?: string;
}

export function RangeSlider({
  min,
  max,
  step = 1,
  value,
  onValueChange,
  label,
  formatValue = (v) => v.toLocaleString(),
  className,
}: RangeSliderProps) {
  return (
    <div className={cn("space-y-3", className)}>
      {label && <div className="text-sm font-medium text-foreground">{label}</div>}
      <Slider
        min={min}
        max={max}
        step={step}
        value={value}
        onValueChange={(val) => onValueChange(val as [number, number])}
        className="w-full"
      />
      <div className="flex justify-between text-xs text-muted-foreground">
        <span>{formatValue(value[0])}</span>
        <span>{formatValue(value[1])}</span>
      </div>
    </div>
  );
}