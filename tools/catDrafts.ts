/* 猫の描き直し案（tools/cat-preview.html で見比べる用。ゲームには使っていない） */
export interface CatDraft { id: string; label: string; size: string; outlineBlack?: boolean; fixedPal?: Record<string, string>; down: [string[], string[][]]; up: [string[], string[][]]; side: [string[], string[][]] }
export const DRAFTS: CatDraft[] = [
 {
  "id": "F",
  "label": "案F：正面・後ろを横顔と同じ大きさにそろえる（輪郭は黒）",
  "size": "高さ 10 マス・正面の幅 8 マス（案 D は 12）",
  "down": [
   [
    "................",
    "................",
    "................",
    "................",
    "................",
    "................",
    ".....k....k.....",
    "....kpk..kpk....",
    "....kokkkkok....",
    "....kokookok....",
    "....kowppwok....",
    ".....kowwok.....",
    "....koowwook.k..",
    "....kooooookkok.",
    "....koooooook..."
   ],
   [
    [
     "....kwwkkwwk...."
    ],
    [
     "....kwwkkook...."
    ],
    [
     "....kookkwwk...."
    ]
   ]
  ],
  "up": [
   [
    "................",
    "................",
    "................",
    "................",
    "................",
    "................",
    ".....k....k.....",
    "....kok..kok....",
    "....kokkkkok....",
    "....kooooook.k..",
    "....kodoodokkok.",
    ".....kooook.kok.",
    "....kooooookkok.",
    "....koddddoook..",
    "....kooooook...."
   ],
   [
    [
     "....kookkook...."
    ],
    [
     "....kookkkkk...."
    ],
    [
     "....kkkkkook...."
    ]
   ]
  ],
  "side": [
   [
    "................",
    "................",
    "................",
    "................",
    "................",
    "................",
    "..........k..k..",
    ".k.......kpkkpk.",
    "kok......koooook",
    "kok......koookok",
    ".kok....kkoowwpk",
    "..koodooooowwk..",
    "..koooooooowk...",
    "..kokkkkkkokk..."
   ],
   [
    [
     "..kok....kok....",
     "..kkk....kkk...."
    ],
    [
     ".kok......kok...",
     ".kkk......kkk..."
    ],
    [
     "...kok..kok.....",
     "...kkk..kkk....."
    ]
   ]
  ]
 },
 {
  "id": "DOG",
  "label": "犬：横向きを基準に、正面・後ろの幅をそろえる",
  "size": "高さ 10〜11 マス・正面の幅 10 マス（猫は 8）",
  "fixedPal": {
   "o": "#d9a066",
   "d": "#8f563b",
   "w": "#f4ecd8",
   "p": "#e86a8a",
   "r": "#d0443e",
   "n": "#1a1c2c"
  },
  "down": [
   [
    "................",
    "................",
    "................",
    "................",
    "................",
    ".....kkkkkk.....",
    "....kooooook....",
    "...kdoooooodk...",
    "...kdokookodk...",
    "...kdowwwwodk...",
    "....kownnwok....",
    ".....kwppwk.....",
    "....krrrrrrk.k..",
    "....koowwookkok.",
    "....koooooook..."
   ],
   [
    [
     "....kwwkkwwk...."
    ],
    [
     "....kwwkkook...."
    ],
    [
     "....kookkwwk...."
    ]
   ]
  ],
  "up": [
   [
    "................",
    "................",
    "................",
    "................",
    "................",
    ".....kkkkkk.....",
    "....kooooook....",
    "...kdoooooodk...",
    "...kdoooooodk...",
    "...kdoooooodk...",
    "....kooooook....",
    "....kooooook....",
    "....krrrrrrk.k..",
    "....kooooookkok.",
    "....koooooook..."
   ],
   [
    [
     "....kookkook...."
    ],
    [
     "....kookkkkk...."
    ],
    [
     "....kkkkkook...."
    ]
   ]
  ],
  "side": [
   [
    "................",
    "................",
    "................",
    "................",
    "................",
    ".........kkkk...",
    "........kooook..",
    ".......kddokook.",
    ".......kddooowwn",
    ".k.....kdkoowwwk",
    "kok.kkkkkrrrkpk.",
    ".kokooooooook...",
    "..kooowwwwook...",
    "..kokkkkkkokk..."
   ],
   [
    [
     "..kok....kok....",
     "..kkk....kkk...."
    ],
    [
     ".kok......kok...",
     ".kkk......kkk..."
    ],
    [
     "...kok..kok.....",
     "...kkk..kkk....."
    ]
   ]
  ]
 }
];
