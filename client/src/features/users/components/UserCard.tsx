import type { ApiUser } from "../api/types";

interface UserCardProps {
  user: ApiUser;
}

export function UserCard({ user }: UserCardProps) {
  const visibleHobbies = user.hobbies.slice(0, 2);
  const extraCount = user.hobbies.length - visibleHobbies.length;

  return (
    <article className="flex h-full flex-col gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
      <div className="flex items-start gap-3">
        <img
          src={user.avatar}
          alt=""
          width={48}
          height={48}
          className="h-12 w-12 flex-shrink-0 rounded-full bg-slate-100"
          loading="lazy"
        />
        <div className="min-w-0 flex-1">
          <p className="truncate font-semibold text-slate-900">
            {user.firstName} {user.lastName}
          </p>
          <div className="mt-0.5 flex items-center gap-1.5 text-sm text-slate-500">
            <span className="truncate">{user.nationality}</span>
            <span className="flex-shrink-0" aria-hidden="true">
              ·
            </span>
            <span className="flex-shrink-0">{user.age}</span>
          </div>
        </div>
      </div>

      {user.hobbies.length > 0 && (
        <div className="mt-auto flex flex-wrap gap-1.5">
          {visibleHobbies.map((hobby) => (
            <span
              key={hobby}
              className="rounded-full bg-indigo-50 px-2 py-0.5 text-xs font-medium text-indigo-700"
            >
              {hobby}
            </span>
          ))}
          {extraCount > 0 && (
            <span className="rounded-full bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-600">
              +{extraCount}
            </span>
          )}
        </div>
      )}
    </article>
  );
}
