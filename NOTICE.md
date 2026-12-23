# Data Attribution

## Tehran Metro network data

The Tehran station graph, names, coordinates, line membership, station relations,
and station-facility fields are derived from
[`mostafa-kheibary/tehran-metro-data`](https://github.com/mostafa-kheibary/tehran-metro-data),
revision recorded in `data/tehran-data-provenance.json`.

That source is licensed under the [Open Database License 1.0 (ODbL-1.0)](https://opendatacommons.org/licenses/odbl/1.0/).
Istgahyab preserves this notice for the Tehran network data and records local
routing normalizations in the provenance file. This notice does not imply an
official affiliation with Tehran Metro or its operators.

## Schedule data

Tehran timetable files are maintained separately from the station graph and are
currently marked `unverified` in `data/tehran-schedule-provenance.json`. They are
shown as estimates and must not be treated as an official real-time service feed.

## Mashhad Metro network data

The Mashhad station graph, station names, coordinates, line membership,
relations, and facility fields are derived from
[`mashhadmetro/mashhad-metro`](https://github.com/mashhadmetro/mashhad-metro)
and its referenced data repository
[`shahriaarrr/mashhad-metro-data`](https://github.com/shahriaarrr/mashhad-metro-data),
with the exact upstream revision and checksum recorded in
`data/mashhad-data-provenance.json`.

The source data is licensed under the [Open Database License 1.0 (ODbL-1.0)](https://opendatacommons.org/licenses/odbl/1.0/).
Istgahyab preserves this notice. Source availability flags are not treated as
real-time service status or routing restrictions. Routing uses the normalized
network connections. See the provenance file for transformations.
