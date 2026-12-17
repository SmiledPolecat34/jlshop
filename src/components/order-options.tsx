import { euros, type CartLine } from '@/commerce/data';

/**
 * Ce que le client a pris en plus de l'article : flocage, contenu du flocage et
 * supplément de chacun. Les anciennes commandes n'ont que le texte global.
 */
export function LineOptions({ line }: { line: CartLine }) {
  const options = line.options?.length
    ? line.options
    : line.printing
      ? [{ label: 'Flocage', value: line.printing }]
      : [];
  if (!options.length) return null;
  return (
    <ul className="line-options" aria-label="Options choisies">
      {options.map((option) => (
        <li key={option.label}>
          <span>{option.label}</span>
          <strong>{option.value || '—'}</strong>
          {option.fee ? (
            line.flockOffered ? (
              <em>offert</em>
            ) : (
              <em>+{euros(option.fee)}</em>
            )
          ) : null}
        </li>
      ))}
    </ul>
  );
}
