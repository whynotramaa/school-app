export function LogoMark({ size = 30, className }: { size?: number; className?: string }) {
  return <img src="/logo.png" width={size} height={size} alt="" aria-hidden className={className} style={{ flex: "none" }} />;
}
