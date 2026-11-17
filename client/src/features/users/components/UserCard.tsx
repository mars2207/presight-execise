import { useEffect, useId, useRef } from "react";
import type { ApiUser } from "../api/types";

interface UserCardProps {
  user: ApiUser;
}

export function UserCard({ user }: UserCardProps) {
  const visibleHobbies = user.hobbies.slice(0, 2);
  const extraCount = user.hobbies.length - visibleHobbies.length;

  return (
    <article className="user-card">
      <div className="user-card__identity">
        <img
          className="user-card__avatar"
          src={user.avatar}
          alt=""
          width={48}
          height={48}
          loading="lazy"
        />
        <div className="user-card__details">
          <p className="user-card__name">
            {user.firstName} {user.lastName}
          </p>
          <div className="user-card__meta">
            <span className="user-card__nationality">{user.nationality}</span>
            <span className="user-card__meta-separator" aria-hidden="true">
              ·
            </span>
            <span className="user-card__age">{user.age}</span>
          </div>
        </div>
      </div>

      {user.hobbies.length > 0 && (
        <div className="user-card__hobbies">
          {visibleHobbies.map((hobby) => (
            <span key={hobby} className="user-card__hobby">
              {hobby}
            </span>
          ))}
          {extraCount > 0 && <HobbyOverflow hobbies={user.hobbies} extraCount={extraCount} />}
        </div>
      )}
    </article>
  );
}

const POPOVER_GAP = 6;
const VIEWPORT_MARGIN = 8;

interface HobbyOverflowProps {
  hobbies: string[];
  extraCount: number;
}

/**
 * The `+n` badge, as a button that opens a popover listing every hobby.
 *
 * Cards live in a fixed-row-height virtualized list, so the full list can't
 * expand inline. A native popover renders in the browser's top layer — never
 * clipped by the list's scroll container — and gets Esc / click-outside
 * dismissal for free. It's positioned next to the badge when it opens, and
 * closed on scroll/resize rather than drifting away from its card.
 */
function HobbyOverflow({ hobbies, extraCount }: HobbyOverflowProps) {
  const popoverId = useId();
  const buttonRef = useRef<HTMLButtonElement>(null);
  const popoverRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const popover = popoverRef.current;
    const button = buttonRef.current;
    if (!popover || !button) return;

    const close = () => popover.hidePopover();
    const onScroll = (event: Event) => {
      // Scrolling inside the popover itself (long hobby lists) shouldn't close it.
      if (!popover.contains(event.target as Node)) close();
    };

    // Hidden until positioned, so it never flashes at the browser's default (centered) spot.
    const onBeforeToggle = (event: Event) => {
      if ((event as ToggleEvent).newState === "open") popover.style.visibility = "hidden";
    };

    const onToggle = (event: Event) => {
      if ((event as ToggleEvent).newState !== "open") {
        document.removeEventListener("scroll", onScroll, true);
        window.removeEventListener("resize", close);
        return;
      }

      // Below the badge, flipped above if it would run off the bottom, and kept inside the viewport horizontally.
      const anchor = button.getBoundingClientRect();
      const { width, height } = popover.getBoundingClientRect();
      const fitsBelow = anchor.bottom + POPOVER_GAP + height <= window.innerHeight - VIEWPORT_MARGIN;
      const top = fitsBelow ? anchor.bottom + POPOVER_GAP : Math.max(VIEWPORT_MARGIN, anchor.top - POPOVER_GAP - height);
      const left = Math.min(
        Math.max(VIEWPORT_MARGIN, anchor.left),
        Math.max(VIEWPORT_MARGIN, window.innerWidth - width - VIEWPORT_MARGIN)
      );
      popover.style.top = `${top}px`;
      popover.style.left = `${left}px`;
      popover.style.visibility = "";

      document.addEventListener("scroll", onScroll, true);
      window.addEventListener("resize", close);
    };

    popover.addEventListener("beforetoggle", onBeforeToggle);
    popover.addEventListener("toggle", onToggle);
    return () => {
      popover.removeEventListener("beforetoggle", onBeforeToggle);
      popover.removeEventListener("toggle", onToggle);
      document.removeEventListener("scroll", onScroll, true);
      window.removeEventListener("resize", close);
    };
  }, []);

  return (
    <>
      <button
        ref={buttonRef}
        type="button"
        className="user-card__hobby-overflow"
        popoverTarget={popoverId}
        aria-label={`Show all ${hobbies.length} hobbies`}
      >
        +{extraCount}
      </button>
      <div ref={popoverRef} id={popoverId} popover="auto" className="hobby-popover">
        <p className="hobby-popover__title">All hobbies ({hobbies.length})</p>
        <ul className="hobby-popover__list">
          {hobbies.map((hobby) => (
            <li key={hobby} className="user-card__hobby">
              {hobby}
            </li>
          ))}
        </ul>
      </div>
    </>
  );
}
