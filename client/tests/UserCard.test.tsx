import { describe, expect, it } from "vitest";
import { fireEvent, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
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
    // Chess/Golf appear twice: as visible card tags and inside the closed popover.
    expect(screen.getAllByText("Chess")[0]).toBeVisible();
    expect(screen.getAllByText("Golf")[0]).toBeVisible();
    // The rest only exist inside the (closed) all-hobbies popover.
    expect(screen.getByText("Tennis")).not.toBeVisible();
    expect(screen.getByText("+2")).toBeInTheDocument();
  });

  it("opens a popover listing every hobby when +n is clicked, and closes it on a second click", async () => {
    const user = userEvent.setup();
    render(<UserCard user={makeUser({ hobbies: ["Chess", "Golf", "Tennis", "Yoga"] })} />);

    const button = screen.getByRole("button", { name: "Show all 4 hobbies" });
    expect(screen.getByText("Yoga")).not.toBeVisible();

    await user.click(button);
    const popover = screen.getByText("All hobbies (4)").parentElement as HTMLElement;
    expect(popover).toBeVisible();
    for (const hobby of ["Chess", "Golf", "Tennis", "Yoga"]) {
      expect(within(popover).getByText(hobby)).toBeVisible();
    }

    await user.click(button);
    expect(popover).not.toBeVisible();
  });

  it("closes the hobby popover when the page scrolls", async () => {
    const user = userEvent.setup();
    render(<UserCard user={makeUser({ hobbies: ["Chess", "Golf", "Tennis"] })} />);

    await user.click(screen.getByRole("button", { name: "Show all 3 hobbies" }));
    const popover = screen.getByText("All hobbies (3)").parentElement as HTMLElement;
    expect(popover).toBeVisible();

    fireEvent.scroll(document);
    expect(popover).not.toBeVisible();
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
