import pytest
import os
import sys

from main import app, db, Player, Pitch


@pytest.fixture
def client():
    """Create a test client for the Flask application."""

    # Point to the actual baseball database for now
    app.config["TESTING"] = True
    baseball_db_path = os.path.join(
        os.path.dirname(__file__), "..", "data", "baseball.db"
    )
    app.config["SQLALCHEMY_DATABASE_URI"] = f"sqlite:///{baseball_db_path}"

    with app.test_client() as client:
        with app.app_context():
            yield client


class TestHealthCheck:
    """Test the health check endpoint."""

    def test_health_check(self, client):
        """Test that health check returns 200 status."""
        response = client.get("/health")

        assert response.status_code == 200
        assert response.get_json() == {"status": "healthy"}


class TestPlayerAPI:
    """Test player-related API endpoints."""

    def test_get_all_players(self, client):
        """Test getting all players returns a paginated envelope."""
        response = client.get("/players")
        body = response.get_json()

        assert response.status_code == 200
        assert "data" in body
        assert "total" in body
        assert body["total"] > 0
        assert len(body["data"]) > 0

        player = body["data"][0]
        assert "player_id" in player
        assert "first_name" in player
        assert "last_name" in player
        assert "team" in player

    def test_get_players_pagination(self, client):
        """Test that page/per_page limit the number of results returned."""
        response = client.get("/players?per_page=5&page=1")
        body = response.get_json()

        assert response.status_code == 200
        assert len(body["data"]) == 5
        assert body["page"] == 1
        assert body["per_page"] == 5

    def test_filter_players_by_team(self, client):
        """Test filtering players by team."""
        response = client.get("/players?team=LAD")
        body = response.get_json()

        assert response.status_code == 200
        assert body["total"] > 0
        assert all(player["team"] == "LAD" for player in body["data"])

    def test_filter_players_by_team_case_insensitive(self, client):
        """Test that team filtering ignores case."""
        response = client.get("/players?team=lad")
        body = response.get_json()

        assert response.status_code == 200
        assert body["total"] > 0
        assert all(player["team"] == "LAD" for player in body["data"])

    def test_filter_players_by_position(self, client):
        """Test filtering players by position."""
        response = client.get("/players?position=SS")
        body = response.get_json()

        assert response.status_code == 200
        assert body["total"] > 0
        assert all(player["primary_position"] == "SS" for player in body["data"])

    def test_filter_players_by_name(self, client):
        """Test filtering players by a partial, case-insensitive name match."""
        response = client.get("/players?name=ohtani")
        body = response.get_json()

        assert response.status_code == 200
        assert body["total"] == 1
        assert body["data"][0]["last_name"] == "Ohtani"

    def test_filter_players_no_match(self, client):
        """Test filtering players with a filter that matches nothing."""
        response = client.get("/players?team=ZZZ")
        body = response.get_json()

        assert response.status_code == 200
        assert body["total"] == 0
        assert body["data"] == []

    def test_get_player_by_id(self, client):
        """Test getting a specific player by ID."""
        all_players = client.get("/players?per_page=1").get_json()
        player_id = all_players["data"][0]["player_id"]

        response = client.get(f"/players/{player_id}")
        body = response.get_json()

        assert response.status_code == 200
        assert body["player_id"] == player_id

    def test_get_nonexistent_player(self, client):
        """Test getting a player that doesn't exist."""
        response = client.get("/players/999999999")

        assert response.status_code == 404
        assert "error" in response.get_json()

    def test_get_teams(self, client):
        """Test that the teams endpoint returns a non-empty, sorted list of codes."""
        response = client.get("/teams")
        body = response.get_json()

        assert response.status_code == 200
        assert isinstance(body, list)
        assert "LAD" in body
        assert body == sorted(body)

    def test_get_positions(self, client):
        """Test that the positions endpoint returns a non-empty list of codes."""
        response = client.get("/positions")
        body = response.get_json()

        assert response.status_code == 200
        assert isinstance(body, list)
        assert "SS" in body


class TestPitchAPI:
    """Test pitch-related API endpoints."""

    def test_get_all_pitches(self, client):
        """Test getting pitches returns a paginated envelope."""
        response = client.get("/pitches")
        body = response.get_json()

        assert response.status_code == 200
        assert body["total"] > 0
        assert len(body["data"]) > 0

        pitch = body["data"][0]
        assert "pitch_id" in pitch
        assert "pitch_type" in pitch
        assert "release_speed" in pitch

    def test_filter_pitches_by_min_speed(self, client):
        """Test filtering pitches thrown at 95 mph or greater."""
        response = client.get("/pitches?min_speed=95&per_page=500")
        body = response.get_json()

        assert response.status_code == 200
        assert body["total"] > 0
        assert all(pitch["release_speed"] >= 95 for pitch in body["data"])

    def test_filter_pitches_by_speed_range(self, client):
        """Test filtering pitches within a min/max speed range."""
        response = client.get("/pitches?min_speed=90&max_speed=95&per_page=500")
        body = response.get_json()

        assert response.status_code == 200
        assert body["total"] > 0
        assert all(90 <= pitch["release_speed"] <= 95 for pitch in body["data"])

    def test_filter_pitches_by_pitch_type(self, client):
        """Test filtering pitches by pitch type."""
        response = client.get("/pitches?pitch_type=FF&per_page=500")
        body = response.get_json()

        assert response.status_code == 200
        assert body["total"] > 0
        assert all(pitch["pitch_type"] == "FF" for pitch in body["data"])

    def test_filter_pitches_by_player_id_thrown_or_seen(self, client):
        """Test that player_id matches pitches the player threw OR saw."""
        players = client.get("/players?per_page=1").get_json()["data"]
        player_id = players[0]["player_id"]

        response = client.get(f"/pitches?player_id={player_id}&per_page=500")
        body = response.get_json()

        assert response.status_code == 200
        assert all(
            pitch["pitcher"] == player_id or pitch["batter"] == player_id
            for pitch in body["data"]
        )

    def test_filter_pitches_by_pitcher(self, client):
        """Test filtering pitches by a specific pitcher only."""
        response = client.get("/pitches?pitcher=453286&per_page=500")
        body = response.get_json()

        assert response.status_code == 200
        assert body["total"] > 0
        assert all(pitch["pitcher"] == 453286 for pitch in body["data"])

    def test_filter_pitches_by_team(self, client):
        """Test filtering pitches by home or away team."""
        response = client.get("/pitches?team=LAD&per_page=500")
        body = response.get_json()

        assert response.status_code == 200
        assert body["total"] > 0
        assert all(
            pitch["home_team"] == "LAD" or pitch["away_team"] == "LAD"
            for pitch in body["data"]
        )

    def test_filter_pitches_no_match(self, client):
        """Test filtering pitches with a filter that matches nothing."""
        response = client.get("/pitches?pitch_type=ZZ")
        body = response.get_json()

        assert response.status_code == 200
        assert body["total"] == 0
        assert body["data"] == []

    def test_get_pitch_types(self, client):
        """Test that the pitch-types endpoint returns a non-empty list of codes."""
        response = client.get("/pitch-types")
        body = response.get_json()

        assert response.status_code == 200
        assert isinstance(body, list)
        assert "FF" in body
