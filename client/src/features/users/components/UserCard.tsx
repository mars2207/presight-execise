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
          {extraCount > 0 && <span className="user-card__hobby-overflow">+{extraCount}</span>}
        </div>
      )}
    </article>
  );
}
