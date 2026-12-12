import React from "react";
import { Heart } from "lucide-react";

export default function FavouriteButton({item, saved, busy, onToggle}) {
  return <button
    type="button"
    className={`btn favourite-button ${saved ? "is-saved" : ""}`}
    onClick={() => onToggle(item)}
    disabled={busy}
    aria-pressed={saved}
    aria-label={`${saved ? "Remove from" : "Save to"} favourites: ${item.title}`}
  >
    <Heart size={17} fill={saved ? "currentColor" : "none"} />
    {saved ? "Saved" : "Save to favourites"}
  </button>;
}
