from flask import Flask, request, jsonify
from flask_cors import CORS
from flask_sqlalchemy import SQLAlchemy
from sqlalchemy import cast, Float, or_
from typing import Optional
from schemas import PitchSchema, PlayerSchema
from pathlib import Path

# Initialize Flask app and extensions
app = Flask(__name__)
CORS(app)

# Get the directory where main.py is located
BASE_DIR = Path(__file__).resolve().parent
print(f"Base directory: {BASE_DIR}")
DB_PATH = BASE_DIR / "data" / "baseball.db"
print(f"Using database path: {DB_PATH}")
app.config["SQLALCHEMY_DATABASE_URI"] = f"sqlite:///{DB_PATH}"
app.config["SQLALCHEMY_TRACK_MODIFICATIONS"] = False

db = SQLAlchemy(app)

# Database Models
class Player(db.Model):
    """SQLAlchemy model for player data."""

    __tablename__ = "players"

    player_id = db.Column(db.Integer, primary_key=True)
    first_name = db.Column(db.String(100), nullable=False)
    last_name = db.Column(db.String(100), nullable=False)
    birthdate = db.Column(db.String, nullable=False)
    birth_country = db.Column(db.String, nullable=True)
    birth_state = db.Column(db.String, nullable=True)
    height_feet = db.Column(db.Integer, nullable=False)
    height_inches = db.Column(db.Integer, nullable=False)
    weight = db.Column(db.Integer, nullable=False)
    team = db.Column(db.String(3), nullable=False)
    primary_position = db.Column(db.String, nullable=False)
    throws = db.Column(db.String(1), nullable=False)
    bats = db.Column(db.String(1), nullable=False)


class Pitch(db.Model):
    """SQLAlchemy model for pitch data."""

    __tablename__ = "pitches"

    rowid = db.Column(db.Integer, primary_key=True, autoincrement=True)

    # Pitch identification
    pitch_type = db.Column(db.String,  nullable=True)
    game_date = db.Column(db.String, nullable=False)
    player_name = db.Column(db.String, nullable=True)  # pitcher's name, "Last, First"

    # Pitcher and batter
    pitcher = db.Column(db.Integer, nullable=False)
    batter = db.Column(db.Integer, nullable=False)

    # Pitch characteristics
    release_speed = db.Column(db.String, nullable=True)
    release_spin_rate = db.Column(db.String, nullable=True)
    release_pos_x = db.Column(db.String, nullable=True)
    release_pos_z = db.Column(db.String, nullable=True)

    # Pitch location
    plate_x = db.Column(db.Float, nullable=True)
    plate_z = db.Column(db.Float, nullable=True)
    zone = db.Column(db.Integer, nullable=True)

    # Pitch result
    type = db.Column(db.String, nullable=True)  # S, B, X
    description = db.Column(db.String, nullable=True)
    events = db.Column(db.String, nullable=True)

    # Count and game situation
    balls = db.Column(db.Integer, nullable=True)
    strikes = db.Column(db.Integer, nullable=True)
    outs_when_up = db.Column(db.Integer, nullable=True)
    inning = db.Column(db.Integer, nullable=True)
    inning_topbot = db.Column(db.String, nullable=True)

    # Batted ball data
    launch_speed = db.Column(db.String, nullable=True)
    launch_angle = db.Column(db.String, nullable=True)
    hit_distance_sc = db.Column(db.String, nullable=True)

    # Player handedness
    stand = db.Column(db.String, nullable=True)  # L or R
    p_throws = db.Column(db.String, nullable=True)  # L or R

    # Teams
    home_team = db.Column(db.String, nullable=True)
    away_team = db.Column(db.String, nullable=True)


# Helpers
def _parse_int(value: Optional[str]) -> Optional[int]:
    """Parse a query string value as an int, returning None if absent/invalid."""
    if value is None or value == "":
        return None
    try:
        return int(value)
    except (TypeError, ValueError):
        return None


def _parse_float(value: Optional[str]) -> Optional[float]:
    """Parse a query string value as a float, returning None if absent/invalid."""
    if value is None or value == "":
        return None
    try:
        return float(value)
    except (TypeError, ValueError):
        return None


def _pagination_params():
    """Read and clamp page/per_page query params to sane defaults/bounds."""
    page = _parse_int(request.args.get("page")) or 1
    per_page = _parse_int(request.args.get("per_page")) or 50
    page = max(page, 1)
    per_page = max(1, min(per_page, 500))
    return page, per_page


def _paginate(query, schema):
    """Apply page/per_page to a query and return a {data, total, page, per_page} payload."""
    page, per_page = _pagination_params()
    total = query.count()
    items = query.offset((page - 1) * per_page).limit(per_page).all()
    return {
        "data": schema.dump(items),
        "total": total,
        "page": page,
        "per_page": per_page,
    }


# Routes
@app.route("/health", methods=["GET"])
def health_check():
    """Health check endpoint."""
    return jsonify({"status": "healthy"}), 200


@app.route("/teams", methods=["GET"])
def get_teams():
    """Get the distinct list of team codes, for populating filter dropdowns."""
    rows = db.session.query(Player.team).distinct().order_by(Player.team).all()
    return jsonify([row[0] for row in rows]), 200


@app.route("/positions", methods=["GET"])
def get_positions():
    """Get the distinct list of primary positions, for populating filter dropdowns."""
    rows = (
        db.session.query(Player.primary_position)
        .distinct()
        .order_by(Player.primary_position)
        .all()
    )
    return jsonify([row[0] for row in rows]), 200


@app.route("/pitch-types", methods=["GET"])
def get_pitch_types():
    """Get the distinct list of pitch types, for populating filter dropdowns."""
    rows = (
        db.session.query(Pitch.pitch_type)
        .filter(Pitch.pitch_type.isnot(None))
        .distinct()
        .order_by(Pitch.pitch_type)
        .all()
    )
    return jsonify([row[0] for row in rows]), 200


@app.route("/players", methods=["GET"])
def get_players():
    """
    Get players, optionally filtered by team, position, batting/throwing hand,
    and a case-insensitive partial match on name. Supports page/per_page paging.
    """
    query = Player.query

    team = request.args.get("team")
    if team:
        query = query.filter(db.func.upper(Player.team) == team.upper())

    position = request.args.get("position")
    if position:
        query = query.filter(db.func.upper(Player.primary_position) == position.upper())

    throws = request.args.get("throws")
    if throws:
        query = query.filter(db.func.upper(Player.throws) == throws.upper())

    bats = request.args.get("bats")
    if bats:
        query = query.filter(db.func.upper(Player.bats) == bats.upper())

    name = request.args.get("name")
    if name:
        pattern = f"%{name}%"
        full_name = Player.first_name + " " + Player.last_name
        query = query.filter(
            or_(
                Player.first_name.ilike(pattern),
                Player.last_name.ilike(pattern),
                full_name.ilike(pattern),
            )
        )

    query = query.order_by(Player.last_name, Player.first_name)

    schema = PlayerSchema(many=True)
    return jsonify(_paginate(query, schema)), 200


@app.route("/players/<int:player_id>", methods=["GET"])
def get_player(player_id):
    """Get a single player by id, or 404 if they don't exist."""
    player = db.session.get(Player, player_id)
    if player is None:
        return jsonify({"error": f"Player {player_id} not found"}), 404

    schema = PlayerSchema()
    return jsonify(schema.dump(player)), 200


@app.route("/pitches", methods=["GET"])
def get_pitches():
    """
    Get pitches, optionally filtered by pitcher, batter, player (pitcher OR
    batter), pitch type, min/max release speed, game date, and team.
    Supports page/per_page paging.
    """
    query = Pitch.query

    pitcher_id = _parse_int(request.args.get("pitcher"))
    if pitcher_id is not None:
        query = query.filter(Pitch.pitcher == pitcher_id)

    batter_id = _parse_int(request.args.get("batter"))
    if batter_id is not None:
        query = query.filter(Pitch.batter == batter_id)

    # Convenience filter for "what pitches did this player throw or see?"
    player_id = _parse_int(request.args.get("player_id"))
    if player_id is not None:
        query = query.filter(
            or_(Pitch.pitcher == player_id, Pitch.batter == player_id)
        )

    pitch_type = request.args.get("pitch_type")
    if pitch_type:
        query = query.filter(db.func.upper(Pitch.pitch_type) == pitch_type.upper())

    # release_speed is stored as TEXT, so range comparisons must cast to a
    # numeric type first or SQLite will compare the values lexicographically.
    min_speed = _parse_float(request.args.get("min_speed"))
    if min_speed is not None:
        query = query.filter(cast(Pitch.release_speed, Float) >= min_speed)

    max_speed = _parse_float(request.args.get("max_speed"))
    if max_speed is not None:
        query = query.filter(cast(Pitch.release_speed, Float) <= max_speed)

    game_date = request.args.get("game_date")
    if game_date:
        query = query.filter(Pitch.game_date == game_date)

    team = request.args.get("team")
    if team:
        query = query.filter(
            or_(
                db.func.upper(Pitch.home_team) == team.upper(),
                db.func.upper(Pitch.away_team) == team.upper(),
            )
        )

    query = query.order_by(Pitch.game_date, Pitch.rowid)

    schema = PitchSchema(many=True)
    return jsonify(_paginate(query, schema)), 200
