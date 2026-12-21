import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { UserDirectoryPage } from "@/features/users/components/UserDirectoryPage";
import type { FacetsResponse, UsersResponse } from "@/features/users/api/types";

function usersPage(page: number): UsersResponse {
  return {
    data: [
      {
        id: page,
        firstName: "Ada",
        lastName: "Lovelace",
        age: 36,
        nationality: "United Kingdom",
        hobbies: ["Chess", "Golf", "Tennis"],
        avatar: "/api/avatars/1.svg",
      },
    ],
    pagination: { page, limit: 30, total: 1, hasMore: false },
  };
}

const facets: FacetsResponse = {
  hobbies: [{ value: "Chess", count: 5 }],
  nationalities: [{ value: "United Kingdom", count: 3 }],
  selected: { hobbies: [], nationalities: [] },
};

function renderPage(initialEntry = "/") {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter initialEntries={[initialEntry]}>
        <Routes>
          <Route path="/" element={<UserDirectoryPage />} />
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>
  );
}

describe("UserDirectoryPage", () => {
  beforeEach(() => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async (input: string | URL) => {
        const url = new URL(String(input), "http://localhost");
        if (url.pathname === "/api/users/facets") {
          return new Response(JSON.stringify(facets), { status: 200 });
        }
        if (url.pathname === "/api/users") {
          const page = Number(url.searchParams.get("page") ?? "1");
          return new Response(JSON.stringify(usersPage(page)), { status: 200 });
        }
        throw new Error(`Unhandled fetch: ${url.pathname}`);
      })
    );
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it("renders users and sidebar facets from the API", async () => {
    renderPage();

    expect(await screen.findByText("Ada Lovelace")).toBeInTheDocument();

    const sidebar = screen.getByRole("group", { name: /nationality/i });
    expect(within(sidebar).getByText("United Kingdom")).toBeInTheDocument();
  });

  it("shows the real count (including 0) for a selected value outside the top 20", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async (input: string | URL) => {
        const url = new URL(String(input), "http://localhost");
        if (url.pathname === "/api/users/facets") {
          const body: FacetsResponse = {
            ...facets,
            selected: { hobbies: [], nationalities: [{ value: "Japan", count: 0 }] },
          };
          return new Response(JSON.stringify(body), { status: 200 });
        }
        return new Response(JSON.stringify(usersPage(1)), { status: 200 });
      })
    );

    renderPage("/?nationality=Japan");

    const sidebar = await screen.findByRole("group", { name: /nationality/i });
    const japan = (await within(sidebar).findByText("Japan")).closest("label");
    expect(japan).not.toBeNull();
    await waitFor(() => expect(within(japan as HTMLElement).getByText("0")).toBeInTheDocument());
    expect(japan).toHaveClass("facet-group__option--zero");
    expect(within(japan as HTMLElement).getByRole("checkbox")).toBeChecked();
  });

  it("shows an error state and can retry when the API fails", async () => {
    const fetchMock = vi.fn(
      async (_url: string, _init?: RequestInit) => new Response(JSON.stringify({ message: "boom" }), { status: 500 })
    );
    vi.stubGlobal("fetch", fetchMock);
    vi.spyOn(console, "error").mockImplementation(() => {});

    renderPage();

    expect(await screen.findByText(/something went wrong/i)).toBeInTheDocument();
    // The facets request fails too, so the sidebar shows its own error instead of "No matches".
    expect(await screen.findByText(/couldn't load filters/i)).toBeInTheDocument();
    expect(screen.queryByText(/no matches/i)).not.toBeInTheDocument();
    // Each message carries a short ref of the x-request-id that was sent, so a
    // user-reported error can be matched to the server's logs.
    const sentIds = fetchMock.mock.calls.map(([, init]) => new Headers(init?.headers).get("x-request-id"));
    expect(sentIds.every((id) => typeof id === "string" && id.length > 0)).toBe(true);
    const shown = screen.getAllByText(/^boom \(ref: [0-9a-f]{8}\)$/);
    expect(shown).toHaveLength(2); // the result list's error state and the sidebar's
    for (const element of shown) {
      const ref = /ref: ([0-9a-f]{8})/.exec(element.textContent ?? "")?.[1];
      expect(sentIds.some((id) => id?.startsWith(ref ?? "-"))).toBe(true);
    }
  });

  it("keeps loaded users and retries inline when the next page fails", async () => {
    let releaseRetry: ((response: Response) => void) | undefined;
    let page2Attempts = 0;
    vi.stubGlobal(
      "fetch",
      vi.fn(async (input: string | URL) => {
        const url = new URL(String(input), "http://localhost");
        if (url.pathname === "/api/users/facets") {
          return new Response(JSON.stringify(facets), { status: 200 });
        }
        if (url.searchParams.get("page") === "1") {
          const first = usersPage(1);
          return new Response(
            JSON.stringify({ ...first, pagination: { page: 1, limit: 30, total: 2, hasMore: true } }),
            { status: 200 }
          );
        }
        page2Attempts += 1;
        if (page2Attempts === 1) {
          return new Response(JSON.stringify({ message: "page 2 down" }), { status: 500 });
        }
        // Hold the retry open so the in-flight state can be asserted.
        return new Promise<Response>((resolve) => {
          releaseRetry = resolve;
        });
      })
    );
    vi.spyOn(console, "error").mockImplementation(() => {});
    const user = userEvent.setup();

    renderPage();

    // The trailing loader row is in view, so page 2 is requested automatically and fails.
    expect(await screen.findByText(/^page 2 down \(ref: [0-9a-f]{8}\)$/)).toBeInTheDocument();
    expect(screen.getByText("Ada Lovelace")).toBeInTheDocument();
    expect(screen.queryByText(/something went wrong/i)).not.toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Retry" }));

    // While the retry is in flight the row shows the spinner, not the stale error.
    expect(await screen.findByText(/loading more/i)).toBeInTheDocument();
    expect(screen.queryByText(/page 2 down/)).not.toBeInTheDocument();

    const grace = {
      id: 2,
      firstName: "Grace",
      lastName: "Hopper",
      age: 85,
      nationality: "United States",
      hobbies: [],
      avatar: "/api/avatars/2.svg",
    };
    releaseRetry?.(
      new Response(JSON.stringify({ data: [grace], pagination: { page: 2, limit: 30, total: 2, hasMore: false } }), {
        status: 200,
      })
    );

    expect(await screen.findByText("Grace Hopper")).toBeInTheDocument();
    expect(screen.getByText("Ada Lovelace")).toBeInTheDocument();
  });

  it("shows the empty state when the API returns no users", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async (input: string | URL) => {
        const url = new URL(String(input), "http://localhost");
        if (url.pathname === "/api/users/facets") {
          return new Response(
            JSON.stringify({ hobbies: [], nationalities: [], selected: { hobbies: [], nationalities: [] } }),
            { status: 200 }
          );
        }
        return new Response(
          JSON.stringify({ data: [], pagination: { page: 1, limit: 30, total: 0, hasMore: false } }),
          { status: 200 }
        );
      })
    );

    renderPage();

    expect(await screen.findByText(/no users found/i)).toBeInTheDocument();
  });

  it("reflects an existing URL query string as the initial view state", async () => {
    renderPage("/?q=ada&nationality=United+Kingdom&sort=age&order=desc");

    await screen.findByText("Ada Lovelace");

    expect(screen.getByRole("searchbox")).toHaveValue("ada");
    expect(screen.getByLabelText(/sort by/i)).toHaveValue("age");
  });

  it("keeps the current results on screen (no skeleton) while a filter change loads", async () => {
    const user = userEvent.setup();
    let releaseFiltered: () => void = () => {};
    vi.stubGlobal(
      "fetch",
      vi.fn(async (input: string | URL) => {
        const url = new URL(String(input), "http://localhost");
        if (url.pathname === "/api/users/facets") {
          return new Response(JSON.stringify(facets), { status: 200 });
        }
        if (url.searchParams.has("hobby")) {
          await new Promise<void>((resolve) => {
            releaseFiltered = resolve;
          });
          const filtered: UsersResponse = {
            ...usersPage(1),
            data: [{ ...usersPage(1).data[0]!, id: 99, firstName: "Grace", lastName: "Hopper" }],
          };
          return new Response(JSON.stringify(filtered), { status: 200 });
        }
        return new Response(JSON.stringify(usersPage(1)), { status: 200 });
      })
    );

    const { container } = renderPage();
    await screen.findByText("Ada Lovelace");
    const results = container.querySelector(".user-directory__results");

    const hobbies = screen.getByRole("group", { name: /hobbies/i });
    await user.click(within(hobbies).getByRole("checkbox", { name: /chess/i }));

    // The new request is in flight: the old card stays, no skeleton swap.
    await waitFor(() => expect(results).toHaveAttribute("aria-busy", "true"));
    expect(screen.getByText("Ada Lovelace")).toBeInTheDocument();
    expect(screen.queryByText(/loading users/i)).not.toBeInTheDocument();

    releaseFiltered();

    expect(await screen.findByText("Grace Hopper")).toBeInTheDocument();
    expect(screen.queryByText("Ada Lovelace")).not.toBeInTheDocument();
    expect(results).toHaveAttribute("aria-busy", "false");
  });

  it("debounces a search keystroke into a new /api/users request with ?q=", async () => {
    const user = userEvent.setup();
    renderPage();
    await screen.findByText("Ada Lovelace");

    const fetchMock = vi.mocked(fetch);
    fetchMock.mockClear();

    await user.type(screen.getByRole("searchbox"), "ada");

    await waitFor(() => {
      const calledWithQuery = fetchMock.mock.calls.some(([input]) => String(input).includes("q=ada"));
      expect(calledWithQuery).toBe(true);
    });
  });
});
