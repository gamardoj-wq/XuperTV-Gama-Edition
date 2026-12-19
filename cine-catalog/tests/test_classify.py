from catalog.classify import classify


def test_anime_section_wins():
    assert classify(section="anime", url="https://x.tld/pelicula/1/") == "anime"


def test_series_section():
    assert classify(section="series", url="https://x.tld/series/1/") == "series"


def test_series_by_seasons():
    assert classify(title="Breaking Bad", has_seasons=True) == "series"


def test_anime_by_genre():
    assert classify(title="Naruto", genres=["Anime"]) == "anime"


def test_animation_is_not_anime():
    assert classify(title="Toy Story", genres=["Animación"]) == "movie"


def test_series_path():
    assert classify(url="https://x.tld/series/1396/breaking-bad/") == "series"


def test_movie_default():
    assert classify(title="Dune") == "movie"
