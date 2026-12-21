import type { CardType } from "../types";
import { cardLabel, maskCardNumber } from "../utils/card";

interface Props {
  cardNumber: string;
  cardholderName: string;
  expiry: string;
  cardType: CardType;
}

export function CardPreview({ cardNumber, cardholderName, expiry, cardType }: Props) {
  return (
    <div
      className={`card-preview card-${cardType}`}
      role="img"
      aria-label={`Card preview${cardholderName ? ` for ${cardholderName}` : ""}`}
    >
      <div className="card-top">
        <span className="chip" aria-hidden="true" />
        <span className="card-brand">{cardType === "unknown" ? "" : cardLabel(cardType)}</span>
      </div>
      <div className="card-number" aria-hidden="true">
        {maskCardNumber(cardNumber, cardType)}
      </div>
      <div className="card-bottom" aria-hidden="true">
        <div>
          <span className="card-caption">Cardholder</span>
          <span className="card-value">{cardholderName.trim() || "YOUR NAME"}</span>
        </div>
        <div>
          <span className="card-caption">Expires</span>
          <span className="card-value">{expiry || "MM/YY"}</span>
        </div>
      </div>
    </div>
  );
}
