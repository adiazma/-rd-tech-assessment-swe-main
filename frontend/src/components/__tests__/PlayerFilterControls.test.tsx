import { describe, test, expect, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import PlayerFilterControls from "../PlayerFilterControls";

describe("PlayerFilterControls", () => {
  test("renders team and position options", () => {
    render(
      <PlayerFilterControls
        onFilterChange={vi.fn()}
        availableTeams={["LAD", "NYY"]}
        availablePositions={["SS", "CF"]}
      />
    );

    expect(screen.getByRole("option", { name: "LAD" })).toBeInTheDocument();
    expect(screen.getByRole("option", { name: "NYY" })).toBeInTheDocument();
    expect(screen.getByRole("option", { name: "SS" })).toBeInTheDocument();
    expect(screen.getByRole("option", { name: "CF" })).toBeInTheDocument();
  });

  test("calls onFilterChange with the selected team", () => {
    const onFilterChange = vi.fn();
    render(
      <PlayerFilterControls
        onFilterChange={onFilterChange}
        availableTeams={["LAD", "NYY"]}
      />
    );

    fireEvent.change(screen.getByLabelText(/team/i), {
      target: { value: "LAD" },
    });

    expect(onFilterChange).toHaveBeenCalledWith({ team: "LAD" });
  });

  test("calls onFilterChange with the entered name", () => {
    const onFilterChange = vi.fn();
    render(<PlayerFilterControls onFilterChange={onFilterChange} />);

    fireEvent.change(screen.getByLabelText(/name/i), {
      target: { value: "Ohtani" },
    });

    expect(onFilterChange).toHaveBeenCalledWith({ name: "Ohtani" });
  });

  test("clear filters resets to an empty filter object", () => {
    const onFilterChange = vi.fn();
    render(
      <PlayerFilterControls
        onFilterChange={onFilterChange}
        availableTeams={["LAD"]}
      />
    );

    fireEvent.change(screen.getByLabelText(/team/i), {
      target: { value: "LAD" },
    });
    fireEvent.click(screen.getByRole("button", { name: /clear filters/i }));

    expect(onFilterChange).toHaveBeenLastCalledWith({});
  });
});
