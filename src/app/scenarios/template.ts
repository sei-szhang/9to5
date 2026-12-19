/**
 * A small valid floor plan spec to start a new scenario from: one floor with a lobby and an
 * office, an exterior door, an interior door and a start point. Edit it in the Floor Spec tab, or
 * replace it with a plan an AI wrote from the instructions under Create a Floor Plan from Image.
 */
const TEMPLATE = `{
  "format": "9to5-floorplan",
  "version": 1,
  "building": {
    "id": "fb-new-scenario",
    "name": "__NAME__",
    "units": "m",
    "scale": {
      "method": "cad",
      "estimated": false,
      "notes": "Starting template, authored in meters."
    }
  },
  "floors": [
    {
      "id": "f1-floor",
      "name": "Floor 1",
      "level": 1,
      "walls": [
        {
          "id": "f1-perimeter",
          "kind": "exterior",
          "points": [
            [
              0,
              0
            ],
            [
              16,
              0
            ],
            [
              16,
              8
            ],
            [
              0,
              8
            ],
            [
              0,
              0
            ]
          ]
        },
        {
          "id": "f1-divider",
          "kind": "interior",
          "points": [
            [
              6,
              0
            ],
            [
              6,
              8
            ]
          ]
        }
      ],
      "spaces": [
        {
          "id": "f1-lobby",
          "kind": "lobby",
          "name": "Lobby",
          "type": "lobby",
          "polygon": [
            [
              0,
              0
            ],
            [
              6,
              0
            ],
            [
              6,
              8
            ],
            [
              0,
              8
            ]
          ]
        },
        {
          "id": "f1-office",
          "kind": "room",
          "name": "Office",
          "type": "office",
          "polygon": [
            [
              6,
              0
            ],
            [
              16,
              0
            ],
            [
              16,
              8
            ],
            [
              6,
              8
            ]
          ]
        }
      ],
      "connections": [
        {
          "id": "f1-lobby-exit",
          "kind": "door",
          "at": [
            0,
            4
          ],
          "width": 1.2,
          "connects": [
            "f1-lobby",
            "outside"
          ]
        },
        {
          "id": "f1-lobby-office",
          "kind": "door",
          "at": [
            6,
            4
          ],
          "width": 1.2,
          "connects": [
            "f1-lobby",
            "f1-office"
          ]
        }
      ],
      "obstacles": [],
      "voids": [],
      "pois": []
    }
  ],
  "connectors": [],
  "starts": [
    {
      "floor": "f1-floor",
      "at": [
        3,
        4
      ],
      "name": "Lobby"
    }
  ],
  "uncertain": []
}`;

/** The starting floor plan spec text for a new scenario called `title`. */
export function newFloorPlanText(title: string): string {
  return TEMPLATE.replace('"__NAME__"', JSON.stringify(title));
}
