import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { SearchInput } from "@/features/users/components/SearchInput";

describe("SearchInput", () => {
  it("updates the visible value immediately but only commits after the debounce delay", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();

    render(<SearchInput value="" onChange={onChange} debounceMs={200} />);
    const input = screen.getByRole("searchbox");

    await user.type(input, "ann");
    expect(input).toHaveValue("ann");
    expect(onChange).not.toHaveBeenCalled();

    await new Promise((resolve) => setTimeout(resolve, 250));
    expect(onChange).toHaveBeenCalledWith("ann");
    expect(onChange).toHaveBeenCalledTimes(1);
  });

  it("resyncs to an external value change (e.g. Clear all / back-forward navigation)", async () => {
    const onChange = vi.fn();
    const { rerender } = render(<SearchInput value="ann" onChange={onChange} debounceMs={200} />);
    expect(screen.getByRole("searchbox")).toHaveValue("ann");

    rerender(<SearchInput value="" onChange={onChange} debounceMs={200} />);
    expect(screen.getByRole("searchbox")).toHaveValue("");

    await new Promise((resolve) => setTimeout(resolve, 250));
    // The resync was external, not a new commit — onChange should not fire again.
    expect(onChange).not.toHaveBeenCalled();
  });
});
