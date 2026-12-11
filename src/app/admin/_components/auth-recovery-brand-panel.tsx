import Image from "next/image";

export function AuthRecoveryBrandPanel() {
  return (
    <aside
      aria-label="Stetsom CMS"
      className="relative hidden flex-1 flex-col items-center justify-center overflow-hidden bg-[#101010] px-10 md:flex"
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_78%_18%,rgba(232,19,42,0.2),transparent_42%),linear-gradient(145deg,#181818,#090909)]"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-28 -bottom-24 h-80 w-80 rounded-full border border-white/5"
      />
      <div className="relative z-10 flex max-w-sm flex-col items-center gap-5 text-center">
        <Image
          src="/logo-pt-br-white.svg"
          alt="Stetsom"
          width={239}
          height={48}
          className="h-auto w-52 object-contain"
        />
        <p className="text-xl font-semibold tracking-tight text-white">
          CMS Stetsom
        </p>
        <p className="max-w-xs text-sm leading-6 text-white/65">
          Gerencie produtos, banners e conteúdo do site institucional.
        </p>
      </div>
    </aside>
  );
}
