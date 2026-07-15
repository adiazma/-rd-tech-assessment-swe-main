import React from "react";
import { Player } from "../types";

interface PlayerTableProps {
  players: Player[];
  isLoading?: boolean;
  error?: string;
  total?: number;
  onSelectPlayer?: (player: Player) => void;
  selectedPlayerId?: number;
}

const PlayerTable: React.FC<PlayerTableProps> = ({
  players,
  isLoading = false,
  error,
  total,
  onSelectPlayer,
  selectedPlayerId,
}) => {
  if (isLoading) {
    return (
      <div className="player-table">
        <div className="loading">Loading players...</div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="player-table">
        <div className="error">Error: {error}</div>
      </div>
    );
  }

  if (players.length === 0) {
    return (
      <div className="player-table">
        <div className="no-data">No players found.</div>
      </div>
    );
  }

  return (
    <div className="player-table">
      <h2>Players ({total ?? players.length})</h2>

      <div className="table-container">
        <table>
          <thead>
            <tr>
              <th>Name</th>
              <th>Team</th>
              <th>Position</th>
              <th>Bats</th>
              <th>Throws</th>
              <th>Height</th>
              <th>Weight</th>
              <th>Born</th>
            </tr>
          </thead>
          <tbody>
            {players.map((player) => (
              <tr
                key={player.player_id}
                className={
                  onSelectPlayer
                    ? `selectable-row${
                        player.player_id === selectedPlayerId ? " selected" : ""
                      }`
                    : undefined
                }
                onClick={
                  onSelectPlayer ? () => onSelectPlayer(player) : undefined
                }
              >
                <td>
                  {player.first_name} {player.last_name}
                </td>
                <td>{player.team}</td>
                <td>{player.primary_position}</td>
                <td>{player.bats}</td>
                <td>{player.throws}</td>
                <td>
                  {player.height_feet}&#39;{player.height_inches}&quot;
                </td>
                <td>{player.weight} lbs</td>
                <td>{player.birthdate}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default PlayerTable;
