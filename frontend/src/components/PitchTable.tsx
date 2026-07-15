import React from "react";
import { Pitch } from "../types";

interface PitchTableProps {
  pitches: Pitch[];
  isLoading?: boolean;
  error?: string;
  total?: number;
}

const PitchTable: React.FC<PitchTableProps> = ({
  pitches,
  isLoading = false,
  error,
  total,
}) => {
  if (isLoading) {
    return (
      <div className="pitch-table">
        <div className="loading">Loading pitches...</div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="pitch-table">
        <div className="error">Error: {error}</div>
      </div>
    );
  }

  if (pitches.length === 0) {
    return (
      <div className="pitch-table">
        <div className="no-data">No pitches found.</div>
      </div>
    );
  }

  return (
    <div className="pitch-table">
      <h2>Pitches ({total ?? pitches.length})</h2>

      <div className="table-container">
        <table>
          <thead>
            <tr>
              <th>Date</th>
              <th>Pitcher</th>
              <th>Type</th>
              <th>Speed (mph)</th>
              <th>Result</th>
              <th>Count</th>
              <th>Inning</th>
              <th>Matchup</th>
            </tr>
          </thead>
          <tbody>
            {pitches.map((pitch) => (
              <tr key={pitch.pitch_id}>
                <td>{pitch.game_date}</td>
                <td>{pitch.player_name ?? pitch.pitcher}</td>
                <td>{pitch.pitch_type ?? "—"}</td>
                <td>{pitch.release_speed ?? "—"}</td>
                <td>{pitch.description ?? "—"}</td>
                <td>
                  {pitch.balls ?? "—"}-{pitch.strikes ?? "—"}
                </td>
                <td>
                  {pitch.inning_topbot ?? ""} {pitch.inning ?? "—"}
                </td>
                <td>
                  {pitch.away_team ?? "?"} @ {pitch.home_team ?? "?"}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default PitchTable;
