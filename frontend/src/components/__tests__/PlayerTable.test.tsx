import { describe, test, expect, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import PlayerTable from "../PlayerTable";
import { Player } from "../../types";

const makePlayer = (overrides: Partial<Player> = {}): Player => ({
  player_id: 1,
  first_name: "Shohei",
  last_name: "Ohtani",
  birthdate: "1994-07-05",
  birth_country: "Japan",
  birth_state: null,
  height_feet: 6,
  height_inches: 3,
  weight: 210,
  team: "LAD",
  primary_position: "RHS",
  throws: "R",
  bats: "L",
  ...overrides,
});

describe("PlayerTable", () => {
  test("shows a loading state", () => {
    render(<PlayerTable players={[]} isLoading />);
    expect(screen.getByText(/loading players/i)).toBeInTheDocument();
  });

  test("shows an error state", () => {
    render(<PlayerTable players={[]} error="Network error" />);
    expect(screen.getByText(/network error/i)).toBeInTheDocument();
  });

  test("shows an empty state when there are no players", () => {
    render(<PlayerTable players={[]} />);
    expect(screen.getByText(/no players found/i)).toBeInTheDocument();
  });

  test("renders a row per player with key fields", () => {
    const players = [
      makePlayer({ player_id: 1, first_name: "Shohei", last_name: "Ohtani" }),
      makePlayer({ player_id: 2, first_name: "Max", last_name: "Scherzer", team: "TOR" }),
    ];
    render(<PlayerTable players={players} total={2} />);

    expect(screen.getByText("Shohei Ohtani")).toBeInTheDocument();
    expect(screen.getByText("Max Scherzer")).toBeInTheDocument();
    expect(screen.getByText("TOR")).toBeInTheDocument();
    expect(screen.getByText(/players \(2\)/i)).toBeInTheDocument();
  });

  test("invokes onSelectPlayer when a row is clicked", () => {
    const player = makePlayer();
    const onSelectPlayer = vi.fn();
    render(
      <PlayerTable players={[player]} onSelectPlayer={onSelectPlayer} />
    );

    fireEvent.click(screen.getByText("Shohei Ohtani"));
    expect(onSelectPlayer).toHaveBeenCalledWith(player);
  });
});
