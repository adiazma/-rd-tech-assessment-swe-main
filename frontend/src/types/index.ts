export interface Player {
  player_id: number;
  first_name: string;
  last_name: string;
  birthdate: string;
  birth_country: string | null;
  birth_state: string | null;
  height_feet: number;
  height_inches: number;
  weight: number;
  team: string;
  primary_position: string;
  throws: "R" | "L";
  bats: "R" | "L" | "S";
}

export interface Pitch {
  pitch_id: number;
  pitch_type: string | null;
  game_date: string;
  player_name: string | null;
  pitcher: number;
  batter: number;
  release_speed: number | null;
  release_spin_rate: number | null;
  release_pos_x: number | null;
  release_pos_z: number | null;
  plate_x: number | null;
  plate_z: number | null;
  zone: number | null;
  type: string | null;
  description: string | null;
  events: string | null;
  balls: number | null;
  strikes: number | null;
  outs_when_up: number | null;
  inning: number | null;
  inning_topbot: string | null;
  launch_speed: number | null;
  launch_angle: number | null;
  hit_distance_sc: number | null;
  stand: string | null;
  p_throws: string | null;
  home_team: string | null;
  away_team: string | null;
}

export interface PlayerFilterOptions {
  team?: string;
  position?: string;
  name?: string;
}

export interface PitchFilterOptions {
  playerId?: number;
  pitchType?: string;
  minSpeed?: number;
  maxSpeed?: number;
  team?: string;
  gameDate?: string;
}

export interface PaginatedResponse<T> {
  data: T[];
  total: number;
  page: number;
  per_page: number;
}
