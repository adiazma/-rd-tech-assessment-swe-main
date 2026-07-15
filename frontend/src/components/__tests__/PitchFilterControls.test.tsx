import { describe, test, expect, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import PitchFilterControls from "../PitchFilterControls";
import { Player } from "../../types";

const player: Player = {
  player_id: 453286,
  first_name: "Max",
  last_name: "Scherzer",
  birthdate: "1984-07-27",
  birth_country: "USA",
  birth_state: "MO",
  height_feet: 6,
  height_inches: 3,
  weight: 185,
  team: "TOR",
  primary_position: "RHS",
  throws: "R",
  bats: "R",
};

describe("PitchFilterControls", () => {
  test("calls onFilterChange with the selected player id as a number", () => {
    const onFilterChange = vi.fn();
    render(
      <PitchFilterControls
        onFilterChange={onFilterChange}
        availablePlayers={[player]}
      />
    );

    fireEvent.change(screen.getByLabelText(/player/i), {
      target: { value: "453286" },
    });

    expect(onFilterChange).toHaveBeenCalledWith({ playerId: 453286 });
  });

  test("calls onFilterChange with numeric min/max speed", () => {
    const onFilterChange = vi.fn();
    render(<PitchFilterControls onFilterChange={onFilterChange} />);

    fireEvent.change(screen.getByLabelText(/min speed/i), {
      target: { value: "95" },
    });
    expect(onFilterChange).toHaveBeenLastCalledWith({ minSpeed: 95 });

    fireEvent.change(screen.getByLabelText(/max speed/i), {
      target: { value: "100" },
    });
    expect(onFilterChange).toHaveBeenLastCalledWith({
      minSpeed: 95,
      maxSpeed: 100,
    });
  });

  test("clear filters resets to an empty filter object", () => {
    const onFilterChange = vi.fn();
    render(<PitchFilterControls onFilterChange={onFilterChange} />);

    fireEvent.change(screen.getByLabelText(/min speed/i), {
      target: { value: "95" },
    });
    fireEvent.click(screen.getByRole("button", { name: /clear filters/i }));

    expect(onFilterChange).toHaveBeenLastCalledWith({});
  });
});
