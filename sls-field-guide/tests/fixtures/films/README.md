# Film fixtures

A 2-second 270 x 480 H.264 + AAC test clip with its poster and captions, and `films.json`, which the
end-to-end suites (`tests/e2e/films.cjs`, `tests/e2e/pwa.cjs`) put into a copy of `dist/` so the film
player can be tested without any real film. `efl-career-abroad` is listed on purpose with no files,
to test the "did not load" state. `course-sls-302` reuses the same clip as a course film (kind `course`). These are test data, not pathway films: never copy them into
`media/films/`.

Made with:

    ffmpeg -f lavfi -i "testsrc2=size=270x480:rate=24:duration=2" -f lavfi -i "sine=frequency=440:duration=2" \
      -c:v libx264 -profile:v baseline -pix_fmt yuv420p -crf 34 -c:a aac -b:a 32k -ac 1 -movflags +faststart \
      -shortest teach-abroad-programs.mp4
    ffmpeg -ss 0.5 -i teach-abroad-programs.mp4 -frames:v 1 -q:v 8 teach-abroad-programs.jpg
