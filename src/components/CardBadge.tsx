import type { CardType } from "../types";
import { cardLabel } from "../utils/card";

interface Props {
  type: CardType;
}

export function CardBadge({ type }: Props) {
  if (type === "unknown") return null;
  return (
    <span className={`badge badge-${type}`} aria-label={`${cardLabel(type)} card detected`}>
      {cardLabel(type)}
    </span>
  );
}
