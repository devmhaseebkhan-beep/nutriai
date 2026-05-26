interface BilingualLabelProps {
  en: string;
  ur: string;
  htmlFor?: string;
}

export function BilingualLabel({ en, ur, htmlFor }: BilingualLabelProps) {
  return (
    <label htmlFor={htmlFor} className="block space-y-0.5">
      <span className="text-sm font-medium leading-none">{en}</span>
      <span className="block text-xs text-muted-foreground">{ur}</span>
    </label>
  );
}

interface BilingualHeadingProps {
  en: string;
  ur: string;
  descriptionEn?: string;
  descriptionUr?: string;
}

export function BilingualHeading({
  en,
  ur,
  descriptionEn,
  descriptionUr,
}: BilingualHeadingProps) {
  return (
    <div className="space-y-1">
      <h2 className="text-xl font-semibold tracking-tight">{en}</h2>
      <p className="text-sm font-medium text-primary">{ur}</p>
      {descriptionEn && (
        <p className="text-sm text-muted-foreground">{descriptionEn}</p>
      )}
      {descriptionUr && (
        <p className="text-xs text-muted-foreground">{descriptionUr}</p>
      )}
    </div>
  );
}
