export const brandLogoSrc = "/images/rindang-teduh-logo.jpeg";

export function BrandLogo({ className = "", alt = "" }: { className?: string; alt?: string }) {
  return (
    <img
      src={brandLogoSrc}
      alt={alt}
      width={225}
      height={225}
      className={`brand-logo ${className}`}
    />
  );
}
