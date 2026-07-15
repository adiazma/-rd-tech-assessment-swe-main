import { describe, test, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import PitchTable from "../PitchTable";
import { Pitch } from "../../types";

const makePitch = (overrides: Partial<Pitch> = {}): Pitch => ({
  pitch_id: 1,
  pitch_type: "FF",
  game_date: "2025-10-16",
  player_name: "Scherzer, Max",
  pitcher: 453286,
  batter: 593871,
  release_speed: 96.4,
  release_spin_rate: 2400,
  release_pos_x: -2.9,
  release_pos_z: 5.6,
  plate_x: 0.1,
  plate_z: 2.3,
  zone: 5,
  type: "S",
  description: "called_strike",
  events: null,
  balls: 1,
  strikes: 2,
  outs_when_up: 1,
  inning: 6,
  inning_topbot: "Bot",
  launch_speed: null,
  launch_angle: null,
  hit_distance_sc: null,
  stand: "L",
  p_throws: "R",
  home_team: "SEA",
  away_team: "TOR",
  ...overrides,
});

describe("PitchTable", () => {
  test("shows a loading state", () => {
    render(<PitchTable pitches={[]} isLoading />);
    expect(screen.getByText(/loading pitches/i)).toBeInTheDocument();
  });

  test("shows an error state", () => {
    render(<PitchTable pitches={[]} error="Network error" />);
    expect(screen.getByText(/network error/i)).toBeInTheDocument();
  });

  test("shows an empty state when there are no pitches", () => {
    render(<PitchTable pitches={[]} />);
    expect(screen.getByText(/no pitches found/i)).toBeInTheDocument();
  });

  test("renders pitch details including speed and pitcher name", () => {
    render(<PitchTable pitches={[makePitch()]} total={1} />);

    expect(screen.getByText("Scherzer, Max")).toBeInTheDocument();
    expect(screen.getByText("FF")).toBeInTheDocument();
    expect(screen.getByText("96.4")).toBeInTheDocument();
    expect(screen.getByText(/pitches \(1\)/i)).toBeInTheDocument();
  });

  test("renders a placeholder for missing release speed", () => {
    render(<PitchTable pitches={[makePitch({ release_speed: null })]} />);
    expect(screen.getAllByText("—").length).toBeGreaterThan(0);
  });
});
