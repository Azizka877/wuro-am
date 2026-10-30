import { Building2 } from "lucide-react";
import Image from "next/image";

interface ImageBienProps {
  src?: string | null;
  alt: string;
  fill?: boolean;
  className?: string;
  containerClassName?: string;
}

export default function ImageBien({
  src,
  alt,
  fill,
  className = "",
  containerClassName = "",
}: ImageBienProps) {
  if (!src) {
    return (
      <div
        className={`bg-gradient-to-br from-surface to-border flex items-center justify-center ${containerClassName}`}
      >
        <Building2 size={32} className="text-muted/40" />
      </div>
    );
  }

  if (fill) {
    return (
      <Image
        src={src}
        alt={alt}
        fill
        className={`object-cover ${className}`}
        sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 25vw"
      />
    );
  }

  return (
    <Image
      src={src}
      alt={alt}
      width={200}
      height={200}
      className={`object-cover ${className}`}
    />
  );
}