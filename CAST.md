# TownLife cast library

Supporting characters for every video (the hero is always the user's ME preset, never from this list).
Each role has a base look; hair, colors, hats, glasses and skin change with the seed, so `member(role, seed)` gives a new person every time.

```js
import { member, randomCast, crowdOf, info } from './cast.js';
const gran = member('grandma', 4182);           // avatar, same look for the same seed
const [a, b] = randomCast(77, 2, { roles: ['bully'] }).map(c => c.av);
const folks = crowdOf(31, 6);                   // background crowd
```

| role | who | ages | voice when speaking | example names |
|---|---|---|---|---|
| `kid_girl` | girl, 11-13 (classmate / crush / new girl) | 11-13 | en-US-AnaNeural +8% +0Hz | Lily, Mia, Zoe, Ava |
| `kid_boy` | boy, 11-13 (classmate / rival / new kid) | 11-13 | en-US-BrianNeural +18% +60Hz | Leo, Max, Sam, Noah |
| `little_sis` | little sister, 6-8 | 6-8 | en-US-AnaNeural +12% +25Hz | Lily, Rosie, Poppy, Daisy |
| `little_bro` | little brother, 6-8 | 6-8 | en-US-AnaNeural +10% -20Hz | Tommy, Ollie, Benny, Charlie |
| `bff` | best friend, same age | 11-13 | en-US-AndrewNeural +15% +55Hz | Jay, Marcus, Dev, Rico |
| `bully` | bully / mean kid | 12-14 | en-US-SteffanNeural +12% +30Hz | Brad, Rex, Dylan, Kyle |
| `nerd` | smart kid with glasses | 11-13 | en-US-BrianNeural +10% +70Hz | Arthur, Nate, Felix, Priya |
| `rich_kid` | rich, show-off kid | 11-13 | en-GB-RyanNeural +10% +40Hz | Chase, Preston, Bianca, Sloane |
| `gamer` | gamer kid in a hoodie | 12-14 | en-US-AndrewNeural +20% +40Hz | Pixel, Ryan, Eli, Jax |
| `teen_girl` | older sister / babysitter, 16 | 15-17 | en-US-JennyNeural +10% +15Hz | Sophie, Jess, Kayla, Amber |
| `mom` | mom | 36-44 | en-US-JennyNeural +5% +0Hz | Mom |
| `dad` | dad | 38-46 | en-US-GuyNeural +5% +0Hz | Dad |
| `grandma` | grandma | 70-82 | en-US-AriaNeural -8% -10Hz | Grandma, Grandma Rose, Nana |
| `grandpa` | grandpa | 72-85 | en-US-ChristopherNeural -10% -12Hz | Grandpa, Grandpa Joe, Pops |
| `teacher` | teacher | 30-50 | en-US-MichelleNeural +0% +0Hz | Ms. Parker, Mr. Lee, Mrs. Gray, Mr. Brooks |
| `principal` | school principal | 50-60 | en-US-EricNeural -5% -5Hz | Principal Hart, Principal Moss |
| `mayor` | town mayor | 55-65 | en-US-EricNeural +0% -15Hz | Mayor Bob, Mayor Higgins |
| `police` | police officer | 30-45 | en-US-RogerNeural +0% -10Hz | Officer Dan, Officer Reyes, Officer Kim |
| `firefighter` | firefighter | 28-45 | en-US-GuyNeural +5% -10Hz | Chief Mike, Firefighter Sue |
| `doctor` | doctor | 35-55 | en-US-ChristopherNeural +0% +0Hz | Dr. Patel, Dr. Moore, Dr. Ana |
| `nurse` | nurse | 25-45 | en-US-EmmaNeural +0% +0Hz | Nurse Joy, Nurse Kelly |
| `chef` | chef / lunch lady | 35-60 | en-GB-ThomasNeural +0% +0Hz | Chef Marco, Lunch Lady Pam |
| `mailman` | mail carrier | 30-55 | en-US-EricNeural +8% +10Hz | Mr. Postman, Gus |
| `shopkeeper` | corner-store owner | 45-65 | en-GB-ThomasNeural -5% -5Hz | Mr. Kim, Mrs. Lopez, Old Sal |
| `coach` | sports coach | 35-50 | en-US-GuyNeural +10% +10Hz | Coach Rick, Coach Val |
| `scientist` | scientist / inventor | 40-70 | en-GB-RyanNeural +5% -5Hz | Dr. Volt, Professor Pip |
| `farmer` | farmer | 45-70 | en-US-RogerNeural -5% -15Hz | Farmer Ted, Farmer Ruth |
| `artist` | artist / musician | 20-35 | en-US-AndrewNeural +0% +0Hz | Remy, Skye, Jules |
| `bus_driver` | school bus driver | 45-65 | en-US-GuyNeural -5% -10Hz | Mr. Ray, Miss Dot |
| `librarian` | librarian | 50-70 | en-US-AriaNeural -10% -5Hz | Mrs. Quill, Mr. Page |
| `neighbor` | next-door neighbor | 30-70 | en-US-ChristopherNeural +0% +0Hz | Mr. Hollis, Mrs. Finch, Old Man Jenkins |
| `skater` | skater teen | 14-17 | en-US-SteffanNeural +15% +20Hz | Zed, Rocco, Vee |

Extra voices for `speakers`: `ME` (en-US-BrianNeural +20% +35Hz), `narrator` (en-US-BrianNeural +20% +35Hz), `announcer` (en-US-AndrewNeural +10% -10Hz), `robot` (en-GB-SoniaNeural -5% -30Hz), `mystery` (en-US-RogerNeural -15% -35Hz)

To make a role speak a line, add `"speakers": [...]` to story.json (one entry per line; `ME` or empty = narrator).
