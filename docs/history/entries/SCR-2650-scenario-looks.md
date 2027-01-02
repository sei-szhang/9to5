## SCR-2650: Finishes, furnishings and pictures per scenario

Asked by: human (2027-01-01): each scenario should look different on the same blueprint, with
defaults for all scenarios at the top and overrides below.

The building finishes, furnishing layout and picture layout take an optional `scenarios` object, by
scenario id: list entries replace or add by room, door or id, `remove` drops defaults, and other
fields replace the file's own. See
[World format](../../spec/04-world-format.md#finishes-furnishings-and-pictures-of-one-scenario).
Older files load unchanged.
