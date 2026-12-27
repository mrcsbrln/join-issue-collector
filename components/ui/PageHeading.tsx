interface PageHeadingProps {
  title: string;
  subtitle: string;
}

export default function PageHeading({ title, subtitle }: PageHeadingProps) {
  return (
    <div className="flex flex-col xl:flex-row xl:items-center gap-1 xl:gap-6 mb-section">
      <h1 className="text-page font-bold text-black whitespace-nowrap">
        {title}
      </h1>
      <div className="hidden xl:block w-px h-10 bg-border shrink-0" />
      <p className="text-lg lg:text-xl text-ink-soft">{subtitle}</p>
      <div className="w-20 h-0.5 bg-blue mt-2 xl:hidden" />
    </div>
  );
}
