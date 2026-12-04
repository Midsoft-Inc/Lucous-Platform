type PageHeaderProps = {
  title: React.ReactNode;
  description?: React.ReactNode;
  actions?: React.ReactNode;
};

export function PageHeader({ title, description, actions }: PageHeaderProps) {
  return (
    <div className="relative isolate mb-8 flex flex-col gap-5 overflow-hidden rounded-3xl border border-primary/10 bg-gradient-to-br from-primary-soft/80 via-surface to-surface px-6 py-7 shadow-card sm:flex-row sm:items-end sm:justify-between sm:px-8 sm:py-8">
      <div aria-hidden className="absolute -right-16 -top-20 -z-10 size-64 rounded-full bg-[#C084FC] opacity-20 blur-3xl" />
      <div aria-hidden className="absolute inset-0 -z-10 bg-dots opacity-40 [mask-image:linear-gradient(90deg,transparent,#000)]" />
      <div className="min-w-0">
        <h1 className="text-3xl font-bold leading-tight tracking-tightest sm:text-4xl">{title}</h1>
        {description && <p className="mt-2 max-w-2xl text-muted">{description}</p>}
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </div>
  );
}
