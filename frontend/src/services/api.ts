import axios from "axios";
import {
  PaginatedResponse,
  Pitch,
  PitchFilterOptions,
  Player,
  PlayerFilterOptions,
} from "../types";

// Falls back to the Flask dev server's default port so `npm run dev`
// works against a locally-running backend without extra setup.
const API_BASE_URL = import.meta.env.VITE_API_URL || "http://localhost:5001";

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    "Content-Type": "application/json",
  },
});

export class ApiService {
  /**
   * Get players, optionally filtered by team/position/name, paginated.
   */
  static async getPlayers(
    filters: PlayerFilterOptions = {},
    page = 1,
    perPage = 50
  ): Promise<PaginatedResponse<Player>> {
    const response = await api.get<PaginatedResponse<Player>>("/players", {
      params: {
        team: filters.team,
        position: filters.position,
        name: filters.name,
        page,
        per_page: perPage,
      },
    });
    return response.data;
  }

  /**
   * Get a single player by id.
   */
  static async getPlayer(playerId: number): Promise<Player> {
    const response = await api.get<Player>(`/players/${playerId}`);
    return response.data;
  }

  /**
   * Get pitches, optionally filtered by player/pitch type/speed/team, paginated.
   */
  static async getPitches(
    filters: PitchFilterOptions = {},
    page = 1,
    perPage = 50
  ): Promise<PaginatedResponse<Pitch>> {
    const response = await api.get<PaginatedResponse<Pitch>>("/pitches", {
      params: {
        player_id: filters.playerId,
        pitch_type: filters.pitchType,
        min_speed: filters.minSpeed,
        max_speed: filters.maxSpeed,
        team: filters.team,
        game_date: filters.gameDate,
        page,
        per_page: perPage,
      },
    });
    return response.data;
  }

  /**
   * Get the distinct list of team codes, for populating filter dropdowns.
   */
  static async getTeams(): Promise<string[]> {
    const response = await api.get<string[]>("/teams");
    return response.data;
  }

  /**
   * Get the distinct list of primary positions, for populating filter dropdowns.
   */
  static async getPositions(): Promise<string[]> {
    const response = await api.get<string[]>("/positions");
    return response.data;
  }

  /**
   * Get the distinct list of pitch types, for populating filter dropdowns.
   */
  static async getPitchTypes(): Promise<string[]> {
    const response = await api.get<string[]>("/pitch-types");
    return response.data;
  }

  /**
   * Health check endpoint
   */
  static async healthCheck(): Promise<{ status: string }> {
    const response = await api.get<{ status: string }>("/health");
    return response.data;
  }
}

export default ApiService;
