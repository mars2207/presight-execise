import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import { UserCard } from "@/features/users/components/UserCard";
import type { ApiUser } from "@/features/users/api/types";

function makeUser(overrides: Partial<ApiUser> = {}): ApiUser {
  return {
    id: 1,
    firstName: "Ada",
    lastName: "Lovelace",
    age: 36,
    nationality: "United Kingdom",
    hobbies: [],
    avatar: "/api/avatars/1.svg",
    ...overrides,
  };
}

describe("UserCard", () => {
  it("renders name, nationality, and age", () => {
    render(<UserCard user={makeUser()} />);
    expect(screen.getByText("Ada Lovelace")).toBeInTheDocument();
    expect(screen.getByText("United Kingdom")).toBeInTheDocument();
    expect(screen.getByText("36")).toBeInTheDocument();
  });

  it("shows at most 2 hobbies plus a +n badge for the rest", () => {
    render(<UserCard user={makeUser({ hobbies: ["Chess", "Golf", "Tennis", "Yoga"] })} />);
    expect(screen.getByText("Chess")).toBeInTheDocument();
    expect(screen.getByText("Golf")).toBeInTheDocument();
    expect(screen.queryByText("Tennis")).not.toBeInTheDocument();
    expect(screen.getByText("+2")).toBeInTheDocument();
  });

  it("shows no hobby badges and no +n when the user has 2 or fewer hobbies", () => {
    render(<UserCard user={makeUser({ hobbies: ["Chess"] })} />);
    expect(screen.getByText("Chess")).toBeInTheDocument();
    expect(screen.queryByText(/^\+\d+$/)).not.toBeInTheDocument();
  });

  it("renders nothing in the hobby row when the user has none", () => {
    render(<UserCard user={makeUser({ hobbies: [] })} />);
    expect(screen.queryByText(/^\+\d+$/)).not.toBeInTheDocument();
  });
});
