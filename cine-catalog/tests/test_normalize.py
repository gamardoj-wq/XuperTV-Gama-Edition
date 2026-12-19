from catalog.normalize import (
    canonical_key,
    normalize_genres,
    normalize_title,
    parse_ratings,
    parse_year,
    slugify,
)


def test_slugify_accents_and_symbols():
    assert slugify("Película: Añejo & Niño") == "pelicula-anejo-nino"


def test_normalize_title_strips_year_and_site():
    assert normalize_title("Vengadores: Doomsday (2026) | Cinecalidad") == "Vengadores: Doomsday"


def test_rating_fraction():
    ratings = parse_ratings("8.9/10")
    assert ratings and ratings[0].normalized == 8.9


def test_rating_percent():
    ratings = parse_ratings("85%")
    assert ratings and ratings[0].normalized == 8.5


def test_rating_comma_and_five_scale():
    ratings = parse_ratings("4,5/5")
    assert ratings and ratings[0].normalized == 9.0


def test_rating_source_hint():
    ratings = parse_ratings("IMDb: 8.1")
    assert ratings and ratings[0].source == "imdb" and ratings[0].normalized == 8.1


def test_year_from_og_title():
    assert parse_year("Ver Vengadores: Doomsday (2026) Online") == 2026
    assert parse_year("sin año") is None


def test_genres_normalized_and_deduped():
    assert normalize_genres(["ciencia ficcion", "Acción", "accion", "Anime"]) == [
        "Ciencia ficción",
        "Acción",
        "Anime",
    ]


def test_canonical_key_dedupes_mirrors():
    a = canonical_key("Vengadores: Doomsday", 2026, "movie")
    b = canonical_key("vengadores doomsday!", 2026, "movie")
    assert a == b == "vengadores-doomsday|2026|movie"
