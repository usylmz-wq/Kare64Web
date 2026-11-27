// Kulüp logosu; yoksa kulüp renginde baş harfler ("Demo Satranç Kulübü" → "DS")
export function ClubLogo({ name, logoUrl, color = "#1f2937", size = 40 }: { name: string; logoUrl?: string | null; color?: string; size?: number }) {
  const initials = name.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]!.toLocaleUpperCase("tr")).join("");
  const style = { width: size, height: size };
  if (logoUrl) {
    // eslint-disable-next-line @next/next/no-img-element -- kulüp logosu kendi route'umuzdan (/logo/<id>)
    return <img src={logoUrl} alt={`${name} logosu`} style={style} className="shrink-0 rounded-lg bg-white object-contain" />;
  }
  return (
    <span style={{ ...style, backgroundColor: color, fontSize: size * 0.36 }} className="grid shrink-0 place-items-center rounded-lg font-semibold text-white" aria-hidden>
      {initials}
    </span>
  );
}
