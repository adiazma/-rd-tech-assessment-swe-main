import React, { ChangeEvent, useState } from "react";
import { PitchFilterOptions, Player } from "../types";

interface PitchFilterControlsProps {
  onFilterChange: (filters: PitchFilterOptions) => void;
  availablePlayers?: Player[];
  availablePitchTypes?: string[];
  availableTeams?: string[];
}

const PitchFilterControls: React.FC<PitchFilterControlsProps> = ({
  onFilterChange,
  availablePlayers = [],
  availablePitchTypes = [],
  availableTeams = [],
}) => {
  const [filters, setFilters] = useState<PitchFilterOptions>({});

  const updateFilters = (next: PitchFilterOptions) => {
    setFilters(next);
    onFilterChange(next);
  };

  const handlePlayerChange = (event: ChangeEvent<HTMLSelectElement>) => {
    const value = event.target.value;
    updateFilters({ ...filters, playerId: value ? Number(value) : undefined });
  };

  const handlePitchTypeChange = (event: ChangeEvent<HTMLSelectElement>) => {
    updateFilters({ ...filters, pitchType: event.target.value || undefined });
  };

  const handleTeamChange = (event: ChangeEvent<HTMLSelectElement>) => {
    updateFilters({ ...filters, team: event.target.value || undefined });
  };

  const handleMinSpeedChange = (event: ChangeEvent<HTMLInputElement>) => {
    const value = event.target.value;
    updateFilters({
      ...filters,
      minSpeed: value === "" ? undefined : Number(value),
    });
  };

  const handleMaxSpeedChange = (event: ChangeEvent<HTMLInputElement>) => {
    const value = event.target.value;
    updateFilters({
      ...filters,
      maxSpeed: value === "" ? undefined : Number(value),
    });
  };

  const clearFilters = () => {
    updateFilters({});
  };

  return (
    <div className="filter-controls">
      <h3>Filter Pitches</h3>

      <div className="filter-row">
        <div className="filter-group">
          <label htmlFor="pitch-player-filter">Player (threw or saw):</label>
          <select
            id="pitch-player-filter"
            value={filters.playerId ?? ""}
            onChange={handlePlayerChange}
          >
            <option value="">All Players</option>
            {availablePlayers.map((player) => (
              <option key={player.player_id} value={player.player_id}>
                {player.first_name} {player.last_name} ({player.team})
              </option>
            ))}
          </select>
        </div>

        <div className="filter-group">
          <label htmlFor="pitch-type-filter">Pitch Type:</label>
          <select
            id="pitch-type-filter"
            value={filters.pitchType || ""}
            onChange={handlePitchTypeChange}
          >
            <option value="">All Types</option>
            {availablePitchTypes.map((pitchType) => (
              <option key={pitchType} value={pitchType}>
                {pitchType}
              </option>
            ))}
          </select>
        </div>

        <div className="filter-group">
          <label htmlFor="pitch-team-filter">Team:</label>
          <select
            id="pitch-team-filter"
            value={filters.team || ""}
            onChange={handleTeamChange}
          >
            <option value="">All Teams</option>
            {availableTeams.map((team) => (
              <option key={team} value={team}>
                {team}
              </option>
            ))}
          </select>
        </div>

        <div className="filter-group">
          <label htmlFor="min-speed-filter">Min Speed (mph):</label>
          <input
            id="min-speed-filter"
            type="number"
            min={0}
            placeholder="e.g. 95"
            value={filters.minSpeed ?? ""}
            onChange={handleMinSpeedChange}
          />
        </div>

        <div className="filter-group">
          <label htmlFor="max-speed-filter">Max Speed (mph):</label>
          <input
            id="max-speed-filter"
            type="number"
            min={0}
            placeholder="e.g. 100"
            value={filters.maxSpeed ?? ""}
            onChange={handleMaxSpeedChange}
          />
        </div>

        <button type="button" onClick={clearFilters} className="clear-filters">
          Clear Filters
        </button>
      </div>
    </div>
  );
};

export default PitchFilterControls;
