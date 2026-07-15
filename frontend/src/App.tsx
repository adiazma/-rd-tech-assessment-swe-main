import React, { useCallback, useEffect, useState } from "react";
import "./App.css";
import { Pitch, PitchFilterOptions, Player, PlayerFilterOptions } from "./types";
import ApiService from "./services/api";
import PlayerFilterControls from "./components/PlayerFilterControls";
import PlayerTable from "./components/PlayerTable";
import PitchFilterControls from "./components/PitchFilterControls";
import PitchTable from "./components/PitchTable";
import Pagination from "./components/Pagination";

const PAGE_SIZE = 25;

const App: React.FC = () => {
  // Filter dropdown option data, loaded once on mount.
  const [availableTeams, setAvailableTeams] = useState<string[]>([]);
  const [availablePositions, setAvailablePositions] = useState<string[]>([]);
  const [availablePitchTypes, setAvailablePitchTypes] = useState<string[]>([]);
  const [allPlayers, setAllPlayers] = useState<Player[]>([]);

  // Player table state.
  const [players, setPlayers] = useState<Player[]>([]);
  const [playerFilters, setPlayerFilters] = useState<PlayerFilterOptions>({});
  const [playerPage, setPlayerPage] = useState(1);
  const [playerTotal, setPlayerTotal] = useState(0);
  const [isLoadingPlayers, setIsLoadingPlayers] = useState(false);
  const [playerError, setPlayerError] = useState<string>("");

  // Pitch table state.
  const [pitches, setPitches] = useState<Pitch[]>([]);
  const [pitchFilters, setPitchFilters] = useState<PitchFilterOptions>({});
  const [pitchPage, setPitchPage] = useState(1);
  const [pitchTotal, setPitchTotal] = useState(0);
  const [isLoadingPitches, setIsLoadingPitches] = useState(false);
  const [pitchError, setPitchError] = useState<string>("");

  // Load filter dropdown option data once.
  useEffect(() => {
    ApiService.getTeams().then(setAvailableTeams).catch(() => {});
    ApiService.getPositions().then(setAvailablePositions).catch(() => {});
    ApiService.getPitchTypes().then(setAvailablePitchTypes).catch(() => {});
    ApiService.getPlayers({}, 1, 500)
      .then((response) => setAllPlayers(response.data))
      .catch(() => {});
  }, []);

  // Fetch players whenever filters or page change.
  useEffect(() => {
    let isCurrent = true;
    setIsLoadingPlayers(true);
    setPlayerError("");

    ApiService.getPlayers(playerFilters, playerPage, PAGE_SIZE)
      .then((response) => {
        if (!isCurrent) return;
        setPlayers(response.data);
        setPlayerTotal(response.total);
      })
      .catch((err) => {
        if (!isCurrent) return;
        setPlayerError(err instanceof Error ? err.message : "Failed to load players");
      })
      .finally(() => {
        if (isCurrent) setIsLoadingPlayers(false);
      });

    return () => {
      isCurrent = false;
    };
  }, [playerFilters, playerPage]);

  // Fetch pitches whenever filters or page change.
  useEffect(() => {
    let isCurrent = true;
    setIsLoadingPitches(true);
    setPitchError("");

    ApiService.getPitches(pitchFilters, pitchPage, PAGE_SIZE)
      .then((response) => {
        if (!isCurrent) return;
        setPitches(response.data);
        setPitchTotal(response.total);
      })
      .catch((err) => {
        if (!isCurrent) return;
        setPitchError(err instanceof Error ? err.message : "Failed to load pitches");
      })
      .finally(() => {
        if (isCurrent) setIsLoadingPitches(false);
      });

    return () => {
      isCurrent = false;
    };
  }, [pitchFilters, pitchPage]);

  const handlePlayerFilterChange = useCallback((filters: PlayerFilterOptions) => {
    setPlayerFilters(filters);
    setPlayerPage(1);
  }, []);

  const handlePitchFilterChange = useCallback((filters: PitchFilterOptions) => {
    setPitchFilters(filters);
    setPitchPage(1);
  }, []);

  return (
    <div className="App">
      <header>
        <h1>Baseball Player Statistics</h1>
        <p>Explore player statistics</p>
      </header>

      <main>
        <section className="filter-section">
          <PlayerFilterControls
            onFilterChange={handlePlayerFilterChange}
            availableTeams={availableTeams}
            availablePositions={availablePositions}
          />
        </section>

        <section className="data-section">
          <PlayerTable
            players={players}
            isLoading={isLoadingPlayers}
            error={playerError}
            total={playerTotal}
          />
          <Pagination
            page={playerPage}
            perPage={PAGE_SIZE}
            total={playerTotal}
            onPageChange={setPlayerPage}
          />
        </section>

        <section className="filter-section">
          <PitchFilterControls
            onFilterChange={handlePitchFilterChange}
            availablePlayers={allPlayers}
            availablePitchTypes={availablePitchTypes}
            availableTeams={availableTeams}
          />
        </section>

        <section className="data-section">
          <PitchTable
            pitches={pitches}
            isLoading={isLoadingPitches}
            error={pitchError}
            total={pitchTotal}
          />
          <Pagination
            page={pitchPage}
            perPage={PAGE_SIZE}
            total={pitchTotal}
            onPageChange={setPitchPage}
          />
        </section>
      </main>

      <footer>
        <p>Houston Astros - Staff Software Engineer Assessment</p>
      </footer>
    </div>
  );
};

export default App;
