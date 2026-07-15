import { describe, test, expect, vi, beforeEach } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import App from "./App";
import ApiService from "./services/api";
import { Pitch, Player } from "./types";

vi.mock("./services/api");

const mockPlayer: Player = {
  player_id: 660271,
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
};

const mockPitch: Pitch = {
  pitch_id: 1,
  pitch_type: "FF",
  game_date: "2025-10-16",
  player_name: "Ohtani, Shohei",
  pitcher: 660271,
  batter: 593871,
  release_speed: 97.1,
  release_spin_rate: 2300,
  release_pos_x: -1.8,
  release_pos_z: 6.1,
  plate_x: 0.2,
  plate_z: 2.5,
  zone: 5,
  type: "S",
  description: "called_strike",
  events: null,
  balls: 1,
  strikes: 1,
  outs_when_up: 0,
  inning: 3,
  inning_topbot: "Top",
  launch_speed: null,
  launch_angle: null,
  hit_distance_sc: null,
  stand: "R",
  p_throws: "R",
  home_team: "LAD",
  away_team: "MIL",
};

describe("App", () => {
  beforeEach(() => {
    vi.mocked(ApiService.getTeams).mockResolvedValue(["LAD", "MIL"]);
    vi.mocked(ApiService.getPositions).mockResolvedValue(["RHS"]);
    vi.mocked(ApiService.getPitchTypes).mockResolvedValue(["FF"]);
    vi.mocked(ApiService.getPlayers).mockResolvedValue({
      data: [mockPlayer],
      total: 1,
      page: 1,
      per_page: 500,
    });
    vi.mocked(ApiService.getPitches).mockResolvedValue({
      data: [mockPitch],
      total: 1,
      page: 1,
      per_page: 25,
    });
  });

  test("renders the header", async () => {
    render(<App />);
    expect(
      screen.getByRole("heading", { name: /baseball player statistics/i })
    ).toBeInTheDocument();
    await waitFor(() => {
      expect(screen.getByText("Shohei Ohtani")).toBeInTheDocument();
    });
  });

  test("loads and displays players and pitches", async () => {
    render(<App />);

    await waitFor(() => {
      expect(screen.getByText("Shohei Ohtani")).toBeInTheDocument();
    });
    expect(screen.getByText("Ohtani, Shohei")).toBeInTheDocument();
    expect(screen.getByText("97.1")).toBeInTheDocument();
  });

  test("shows an error message when the players request fails", async () => {
    vi.mocked(ApiService.getPlayers).mockRejectedValue(new Error("boom"));
    render(<App />);

    await waitFor(() => {
      expect(screen.getByText(/error: boom/i)).toBeInTheDocument();
    });
  });
});
