import Link from "next/link";
import { Icon } from "@/campus";

type Props = {
  title: React.ReactNode;
  subtitle?: React.ReactNode;
  back?: { href: string; label: string };
  actions?: React.ReactNode;
  tabs?: React.ReactNode;
};

export function PageHeader({ title, subtitle, back, actions, tabs }: Props) {
  return (
    <div className={tabs ? undefined : "border-b border-line"}>
      <header className="mx-auto flex w-full max-w-[1280px] flex-wrap items-end gap-x-8 gap-y-5 px-5 pt-8 pb-6 sm:px-8 sm:pt-10 sm:pb-8">
        <div className="min-w-0 flex-1 basis-72">
          {back && (
            <Link href={back.href} className="label2 mb-4 inline-flex items-center gap-1.5 text-ink-3 transition-colors hover:text-ink">
              <Icon name="chevron-left" size={16} />
              {back.label}
            </Link>
          )}
          <h1 className="moment2">{title}</h1>
          {subtitle && <p className="body2 mt-2 max-w-2xl text-ink-2">{subtitle}</p>}
        </div>
        {actions && <div className="flex flex-wrap items-center gap-3">{actions}</div>}
      </header>
      {tabs}
    </div>
  );
}

export function PageBody({ children, narrow }: { children: React.ReactNode; narrow?: boolean }) {
  return (
    <div className="page-in mx-auto w-full max-w-[1280px] px-5 py-8 sm:px-8 sm:py-10">
      {narrow ? <div className="mx-auto max-w-3xl">{children}</div> : children}
    </div>
  );
}

export function Section({ title, description, actions, children }: { title: string; description?: React.ReactNode; actions?: React.ReactNode; children: React.ReactNode }) {
  return (
    <section className="mb-12 last:mb-0">
      <div className="mb-5 flex flex-wrap items-end justify-between gap-x-6 gap-y-3">
        <div className="min-w-0">
          <h2 className="title2">{title}</h2>
          {description && <p className="body2 mt-1 max-w-2xl text-ink-2">{description}</p>}
        </div>
        {actions && <div className="flex flex-wrap items-center gap-3">{actions}</div>}
      </div>
      {children}
    </section>
  );
}
