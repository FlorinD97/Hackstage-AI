import Link from "next/link";

export function Logo() {
  return (
    <Link href="/" className="flex items-center gap-2">
      <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-primary-2 to-accent">
        <div className="eq text-white"><span /><span /><span /></div>
      </div>
      <span className="font-display text-xl font-bold">Fan<span className="text-gradient">Stage</span></span>
    </Link>
  );
}
