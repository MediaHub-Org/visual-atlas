// Initial editorial candidates. Titles and memberships need independent review;
// release dates, platforms, rights and continuities are intentionally omitted.
import {readFile, writeFile} from 'node:fs/promises';

const games = [
  ['fifa-ea-sports-fc', 'FIFA / EA Sports FC', ['FIFA 21', 'FIFA 22', 'FIFA 23', 'EA Sports FC 24', 'EA Sports FC 25', 'FIFA 12', 'FIFA 13', 'FIFA 14', 'FIFA 15', 'FIFA 16', 'FIFA 17', 'FIFA 18', 'FIFA 19', 'FIFA 20', 'EA Sports FC 26', 'EA Sports FC 27', 'FIFA 2005', 'FIFA 06', 'FIFA 07', 'FIFA 08', 'FIFA 09', 'FIFA 10', 'FIFA 11']],
  ['pes-efootball', 'Pro Evolution Soccer / eFootball', ['Pro Evolution Soccer 2017', 'Pro Evolution Soccer 2018', 'Pro Evolution Soccer 2019', 'eFootball PES 2020', 'eFootball', 'eFootball PES 2021 SEASON UPDATE', 'Pro Evolution Soccer 2014', 'Pro Evolution Soccer 2015', 'Pro Evolution Soccer 2016']],
  ['nba-2k', 'NBA 2K', ['NBA 2K22', 'NBA 2K23', 'NBA 2K24', 'NBA 2K25', 'NBA 2K26', 'NBA 2K27']],
  ['nba-live', 'NBA Live', ['NBA Live 15', 'NBA Live 16', 'NBA Live 18']],
  ['wwe-2k', 'WWE 2K', ['WWE 2K23', 'WWE 2K24', 'WWE 2K25', 'WWE 2K26', 'WWE 2K Battlegrounds']],
  ['ea-sports-ufc', 'EA Sports UFC', ['EA Sports UFC', 'EA Sports UFC 2', 'EA Sports UFC 3', 'EA Sports UFC 4', 'EA Sports UFC 5']],
  ['madden-nfl', 'Madden NFL', ['Madden NFL 15', 'Madden NFL 16', 'Madden NFL 17', 'Madden NFL 18', 'Madden NFL 19', 'Madden NFL 20', 'Madden NFL 21', 'Madden NFL 22', 'Madden NFL 23', 'Madden NFL 24']],
  ['ea-sports-nhl', 'EA Sports NHL', ['NHL 15', 'NHL 16', 'NHL 17', 'NHL 18', 'NHL 19', 'NHL 22', 'NHL 23', 'NHL 24', 'NHL 25', 'NHL 26']],
  ['mlb-the-show', 'MLB The Show', ['MLB The Show 21', 'MLB The Show 22', 'MLB The Show 23', 'MLB The Show 24', 'MLB The Show 25']],
  ['pga-tour-2k', 'PGA Tour 2K', ['PGA TOUR 2K23', 'PGA TOUR 2K25']],
  ['topspin', 'TopSpin', ['TopSpin 2K25']],
  ['f1-games', 'F1', ['F1 2019', 'F1 2020', 'F1 25']],
  ['call-of-duty', 'Call of Duty', ['Call of Duty', 'Call of Duty 2', 'Call of Duty 4: Modern Warfare', 'Call of Duty: Black Ops', 'Call of Duty: Warzone', 'Call of Duty: Modern Warfare 2 (2009)', 'Call of Duty: Modern Warfare 3 (2011)', 'Call of Duty: Modern Warfare (2019)', 'Call of Duty: Modern Warfare II (2022)', 'Call of Duty: Modern Warfare III (2023)', 'Call of Duty: Black Ops II', 'Call of Duty: Black Ops III', 'Call of Duty: Black Ops 4', 'Call of Duty: Black Ops Cold War', 'Call of Duty: Black Ops 6', 'Call of Duty: Black Ops 7', 'Call of Duty: Modern Warfare 4']],
  ['grand-theft-auto', 'Grand Theft Auto', ['Grand Theft Auto', 'Grand Theft Auto 2', 'Grand Theft Auto III', 'Grand Theft Auto: Vice City', 'Grand Theft Auto: San Andreas', 'Grand Theft Auto IV', 'Grand Theft Auto V', 'Grand Theft Auto: Liberty City Stories', 'Grand Theft Auto: Vice City Stories', 'Grand Theft Auto: Chinatown Wars', 'Grand Theft Auto VI']],
  ['minecraft', 'Minecraft', ['Minecraft', 'Minecraft: Story Mode', 'Minecraft Dungeons', 'Minecraft Legends']],
  ['tetris', 'Tetris', ['Tetris', 'Tetris Effect', 'Tetris 99', 'Tetris Worlds']],
  ['forza-horizon', 'Forza Horizon', ['Forza Horizon', 'Forza Horizon 2', 'Forza Horizon 3', 'Forza Horizon 4', 'Forza Horizon 5']],
  ['the-witcher', 'The Witcher', ['The Witcher', 'The Witcher 2: Assassins of Kings', 'The Witcher 3: Wild Hunt', 'Thronebreaker: The Witcher Tales', 'The Witcher IV']],
  ['avatar-cameron', 'Avatar (James Cameron)', ["James Cameron's Avatar: The Game", 'Avatar: Frontiers of Pandora']],
  ['middle-earth', 'Middle-earth', ['The Lord of the Rings: The Two Towers', 'The Lord of the Rings: The Return of the King', 'Middle-earth: Shadow of Mordor', 'Middle-earth: Shadow of War', 'The Lord of the Rings: Gollum']],
  ['star-wars', 'Star Wars', ['Star Wars: Knights of the Old Republic', 'Star Wars: Knights of the Old Republic II: The Sith Lords', 'Star Wars Jedi: Fallen Order', 'Star Wars Jedi: Survivor']],
  ['pokemon', 'Pokemon', ['Pokémon Red', 'Pokémon Blue', 'Pokémon Gold', 'Pokémon Silver', 'Pokémon Ruby', 'Pokémon Sapphire']],
  ['resident-evil', 'Resident Evil', ['Resident Evil', 'Resident Evil 2', 'Resident Evil 3: Nemesis', 'Resident Evil 4', 'Resident Evil 7: Biohazard', 'Resident Evil Code: Veronica', 'Resident Evil Zero', 'Resident Evil 5', 'Resident Evil: Revelations', 'Resident Evil 6', 'Resident Evil: Revelations 2', 'Resident Evil Village']],
  ['spider-man', 'Spider-Man', ["Marvel's Spider-Man", "Marvel's Spider-Man: Miles Morales", "Marvel's Spider-Man 2", 'Spider-Man: Shattered Dimensions']],
  ['toy-story', 'Toy Story / Lightyear', ['Toy Story', 'Toy Story 2: Buzz Lightyear to the Rescue', 'Toy Story 3', 'Toy Story Mania!']],
  ['jurassic', 'Jurassic Park / Jurassic World', ['Jurassic Park: Operation Genesis', 'Jurassic World Evolution', 'Jurassic World Evolution 2', 'Jurassic Park: The Game']],
  ['wizarding-world', 'Wizarding World', ["Harry Potter and the Philosopher's Stone", 'Harry Potter and the Chamber of Secrets', 'Harry Potter and the Prisoner of Azkaban', 'Hogwarts Legacy']],
  ['spongebob', 'SpongeBob SquarePants', ['SpongeBob SquarePants: Battle for Bikini Bottom', 'The SpongeBob SquarePants Movie', 'SpongeBob SquarePants: The Cosmic Shake', 'SpongeBob SquarePants: The Yellow Avenger']],
  ['super-mario', 'Super Mario', ['Super Mario Bros.', 'Super Mario Bros. 2', 'Super Mario Bros. 3', 'Super Mario World', 'Super Mario 64', 'Super Mario Odyssey', 'Super Mario Land', 'Super Mario Land 2: 6 Golden Coins', 'Super Mario Sunshine', 'New Super Mario Bros.', 'Super Mario Galaxy', 'New Super Mario Bros. Wii', 'Super Mario Galaxy 2', 'Super Mario 3D Land', 'New Super Mario Bros. 2', 'New Super Mario Bros. U', 'Super Mario 3D World', 'Super Mario Maker', 'Super Mario Run', 'Super Mario Maker 2', 'Super Mario Bros. Wonder']],
  ['the-legend-of-zelda', 'The Legend of Zelda', ['The Legend of Zelda', 'Zelda II: The Adventure of Link', 'The Legend of Zelda: A Link to the Past', 'The Legend of Zelda: Ocarina of Time', 'The Legend of Zelda: Breath of the Wild', "The Legend of Zelda: Link's Awakening", "The Legend of Zelda: Majora's Mask", 'The Legend of Zelda: Oracle of Seasons', 'The Legend of Zelda: Oracle of Ages', 'The Legend of Zelda: Four Swords', 'The Legend of Zelda: The Wind Waker', 'The Legend of Zelda: Four Swords Adventures', 'The Legend of Zelda: The Minish Cap', 'The Legend of Zelda: Twilight Princess', 'The Legend of Zelda: Phantom Hourglass', 'The Legend of Zelda: Spirit Tracks', 'The Legend of Zelda: Skyward Sword', 'The Legend of Zelda: A Link Between Worlds', 'The Legend of Zelda: Tri Force Heroes', 'The Legend of Zelda: Tears of the Kingdom', 'The Legend of Zelda: Echoes of Wisdom']],
  ['sonic', 'Sonic the Hedgehog', ['Sonic the Hedgehog', 'Sonic the Hedgehog 2', 'Sonic the Hedgehog 3', 'Sonic Adventure', 'Sonic Mania']],
  ['tomb-raider', 'Tomb Raider', ['Tomb Raider', 'Tomb Raider II', 'Tomb Raider III', 'Tomb Raider: Legend', 'Rise of the Tomb Raider']],
  ['assassins-creed', "Assassin's Creed", ["Assassin's Creed", "Assassin's Creed II", "Assassin's Creed Brotherhood", "Assassin's Creed Origins", "Assassin's Creed Odyssey", "Assassin's Creed Revelations", "Assassin's Creed III", "Assassin's Creed IV: Black Flag", "Assassin's Creed Rogue", "Assassin's Creed Unity", "Assassin's Creed Syndicate", "Assassin's Creed Valhalla", "Assassin's Creed Mirage", "Assassin's Creed Shadows", "Assassin's Creed Chronicles: China", "Assassin's Creed Chronicles: India", "Assassin's Creed Chronicles: Russia"]],
  ['final-fantasy', 'Final Fantasy', ['Final Fantasy', 'Final Fantasy II', 'Final Fantasy III', 'Final Fantasy IV', 'Final Fantasy VII']],
  ['god-of-war', 'God of War', ['God of War', 'God of War II', 'God of War III', 'God of War Ragnarök', 'God of War: Betrayal', 'God of War: Chains of Olympus', 'God of War: Ghost of Sparta', 'God of War: Ascension', 'God of War (2018)', 'God of War Sons of Sparta']],
  ['mass-effect', 'Mass Effect', ['Mass Effect', 'Mass Effect 2', 'Mass Effect 3', 'Mass Effect: Andromeda']],
  ['uncharted', 'Uncharted', ["Uncharted: Drake's Fortune", 'Uncharted 2: Among Thieves', "Uncharted 3: Drake's Deception", "Uncharted 4: A Thief's End", 'Uncharted: Golden Abyss', 'Uncharted: Fight for Fortune']],
  ['horizon', 'Horizon', ['Horizon Zero Dawn', 'Horizon Forbidden West', 'Horizon Call of the Mountain', 'LEGO Horizon Adventures']],
  ['last-of-us', 'The Last of Us', ['The Last of Us', 'The Last of Us Part II', 'The Last of Us: Left Behind']],
  ['halo', 'Halo', ['Halo: Combat Evolved', 'Halo 2', 'Halo 3', 'Halo 4', 'Halo Infinite', 'Halo Wars', 'Halo 3: ODST', 'Halo: Reach', 'Halo: Spartan Assault', 'Halo: Spartan Strike', 'Halo 5: Guardians', 'Halo Wars 2']],
  ['gears-of-war', 'Gears of War', ['Gears of War', 'Gears of War 2', 'Gears of War 3', 'Gears of War: Judgment', 'Gears of War 4', 'Gears 5', 'Gears Tactics', 'Gears of War: E-Day']],
  ['fable', 'Fable', ['Fable (2004)', 'Fable II', 'Fable III', 'Fable: The Journey', 'Fable (2027)']],
  ['dark-souls', 'Dark Souls', ['Dark Souls', 'Dark Souls II', 'Dark Souls III']],
  ['devil-may-cry', 'Devil May Cry', ['Devil May Cry', 'Devil May Cry 2', "Devil May Cry 3: Dante's Awakening", 'Devil May Cry 4', 'DmC: Devil May Cry', 'Devil May Cry 5']],
  ['metal-gear', 'Metal Gear', ['Metal Gear', 'Metal Gear 2: Solid Snake', 'Metal Gear Solid', 'Metal Gear Solid 2: Sons of Liberty', 'Metal Gear Solid 3: Snake Eater']],
  ['street-fighter', 'Street Fighter', ['Street Fighter', 'Street Fighter II', 'Street Fighter III', 'Street Fighter IV', 'Street Fighter 6']],
  ['mortal-kombat', 'Mortal Kombat', ['Mortal Kombat', 'Mortal Kombat II', 'Mortal Kombat 3', 'Mortal Kombat 11']],
  ['tekken', 'Tekken', ['Tekken', 'Tekken 2', 'Tekken 3', 'Tekken 7', 'Tekken 8']],
  ['silent-hill', 'Silent Hill', ['Silent Hill', 'Silent Hill 2', 'Silent Hill 3', 'Silent Hill 4: The Room']],
  ['castlevania', 'Castlevania', ['Castlevania', "Castlevania II: Simon's Quest", "Castlevania III: Dracula's Curse", 'Castlevania: Symphony of the Night']],
  ['counter-strike', 'Counter-Strike', ['Counter-Strike', 'Counter-Strike: Condition Zero', 'Counter-Strike: Source', 'Counter-Strike 2', 'Counter-Strike: Global Offensive']],
  ['half-life', 'Half-Life', ['Half-Life', 'Half-Life: Opposing Force', 'Half-Life: Blue Shift', 'Half-Life 2', 'Half-Life 2: Episode One', 'Half-Life 2: Episode Two', 'Half-Life: Alyx']],
  ['portal', 'Portal', ['Portal', 'Portal 2']],
  ['dota', 'Dota', ['Dota 2', 'Dota Underlords', 'Artifact']],
  ['league-of-legends', 'League of Legends', ['League of Legends', 'Legends of Runeterra', 'Ruined King: A League of Legends Story', 'The Mageseeker: A League of Legends Story', 'Song of Nunu: A League of Legends Story', 'CONVERGENCE: A League of Legends Story']],
  ['warcraft', 'Warcraft', ['Warcraft: Orcs & Humans', 'Warcraft II: Tides of Darkness', 'Warcraft III: Reign of Chaos', 'World of Warcraft', 'Hearthstone', 'Warcraft Rumble']],
  ['civilization', 'Civilization', ["Sid Meier's Civilization", "Sid Meier's Civilization II", "Sid Meier's Civilization III", "Sid Meier's Civilization IV", "Sid Meier's Civilization V", "Sid Meier's Civilization VI", "Sid Meier's Civilization VII"]],
  ['fallout', 'Fallout', ['Fallout', 'Fallout 2', 'Fallout 3', 'Fallout: New Vegas', 'Fallout 4', 'Fallout 76', 'Fallout Shelter']],
  ['elden-ring', 'Elden Ring', ['Elden Ring', 'Elden Ring Nightreign', 'Elden Ring: Shadow of the Erdtree']],
  ['monster-hunter', 'Monster Hunter', ['Monster Hunter', 'Monster Hunter Freedom', 'Monster Hunter Tri', 'Monster Hunter: World', 'Monster Hunter Rise', 'Monster Hunter Wilds']],
];
const novels = [
  ['the-witcher', 'The Witcher', ['Blood of Elves', 'Time of Contempt', 'Baptism of Fire', 'The Tower of the Swallow', 'The Lady of the Lake', 'Season of Storms', 'Crossroads of Ravens', 'The Last Wish', 'Sword of Destiny']],
  ['middle-earth', 'Middle-earth', ['The Hobbit', 'The Fellowship of the Ring', 'The Two Towers', 'The Return of the King']],
  ['wizarding-world', 'Wizarding World', ["Harry Potter and the Philosopher's Stone", 'Harry Potter and the Chamber of Secrets', 'Harry Potter and the Prisoner of Azkaban', 'Harry Potter and the Goblet of Fire', 'Harry Potter and the Order of the Phoenix', 'Harry Potter and the Half-Blood Prince', 'Harry Potter and the Deathly Hallows']],
  ['dune', 'Dune', ['Dune', 'Dune Messiah', 'Children of Dune', 'God Emperor of Dune', 'Heretics of Dune', 'Chapterhouse: Dune']],
  ['hunger-games', 'The Hunger Games', ['The Hunger Games', 'Catching Fire', 'Mockingjay', 'The Ballad of Songbirds and Snakes', 'Sunrise on the Reaping']],
  ['game-of-thrones', 'Game of Thrones', ['A Game of Thrones', 'A Clash of Kings', 'A Storm of Swords', 'A Feast for Crows', 'A Dance with Dragons']],
  ['percy-jackson', 'Percy Jackson', ['The Lightning Thief', 'The Sea of Monsters', "The Titan's Curse", 'The Battle of the Labyrinth', 'The Last Olympian', 'The Chalice of the Gods', 'Wrath of the Triple Goddess', 'The Lost Hero', 'The Son of Neptune', 'The Mark of Athena', 'The House of Hades', 'The Blood of Olympus']],
  ['warcraft', 'Warcraft', ['World of Warcraft: Arthas: Rise of the Lich King', 'World of Warcraft: The Shattering', 'World of Warcraft: Wolfheart', 'World of Warcraft: War Crimes', 'World of Warcraft: Before the Storm']],
  ['narnia', 'The Chronicles of Narnia', ['The Lion, the Witch and the Wardrobe', 'Prince Caspian', 'The Voyage of the Dawn Treader', 'The Silver Chair', 'The Horse and His Boy', "The Magician's Nephew", 'The Last Battle']],
  ['foundation', 'Foundation', ['Foundation', 'Foundation and Empire', 'Second Foundation', "Foundation's Edge", 'Foundation and Earth', 'Prelude to Foundation', 'Forward the Foundation']],
  ['mistborn', 'Mistborn', ['Mistborn: The Final Empire', 'The Well of Ascension', 'The Hero of Ages']],
  ['stormlight-archive', 'The Stormlight Archive', ['The Way of Kings', 'Words of Radiance', 'Oathbringer', 'Rhythm of War', 'Wind and Truth']],
  ['red-rising', 'Red Rising', ['Red Rising', 'Golden Son', 'Morning Star', 'Iron Gold', 'Dark Age', 'Light Bringer']],
  ['hercule-poirot', 'Hercule Poirot', ['The Mysterious Affair at Styles', 'Murder on the Orient Express', 'The ABC Murders', 'Death on the Nile', 'Five Little Pigs', 'Curtain']],
  ['god-of-war', 'God of War', ['God of War (2010 Novel)', 'God of War II (Novel)', 'God of War (2018 Novel)']],
  ['uncharted', 'Uncharted', ['Uncharted: The Fourth Labyrinth']],
  ['halo', 'Halo', ['Halo: The Fall of Reach', 'Halo: The Flood', 'Halo: First Strike', 'Halo: Ghosts of Onyx', 'Halo: Contact Harvest', 'Halo: The Cole Protocol']],
  ['gears-of-war', 'Gears of War', ['Gears of War: Aspho Fields', "Gears of War: Jacinto's Remnant", 'Gears of War: Anvil Gate', "Gears of War: Coalition's End", 'Gears of War: The Slab', 'Gears of War: Ascendance', 'Gears of War: Bloodlines', 'Gears of War: Ephyra Rising']],
  ['fable', 'Fable', ['Fable: The Balverine Order', 'Fable: Blood Ties', 'Fable: Edge of the World']],
  ['spider-man-insomniac', "Marvel's Spider-Man (Insomniac)", ["Marvel's Spider-Man: Hostile Takeover", "Marvel's Spider-Man: Miles Morales - Wings of Fury"]],
  ['assassins-creed', "Assassin's Creed", ["Assassin's Creed: Renaissance", "Assassin's Creed: Brotherhood", "Assassin's Creed: The Secret Crusade", "Assassin's Creed: Revelations", "Assassin's Creed: Forsaken", "Assassin's Creed: Black Flag"]],
  ['resident-evil', 'Resident Evil', ['Resident Evil: The Umbrella Conspiracy', 'Resident Evil: Caliban Cove', 'Resident Evil: City of the Dead']],
  ['devil-may-cry', 'Devil May Cry', ['Devil May Cry Volume 1', 'Devil May Cry Volume 2', 'Devil May Cry 4: Deadly Fortune', 'Devil May Cry 5: Before the Nightmare']],
];
const extraNovelSources = {
  'narnia': {name: 'C. S. Lewis', source: 'https://www.cslewis.com/the-narnian-order-of-things/'},
  'foundation': {name: 'Isaac Asimov', source: 'https://www.penguinrandomhouse.com/series/FOU/foundation/'},
  'mistborn': {name: 'Brandon Sanderson', source: 'https://www.brandonsanderson.com/pages/the-mistborn-saga-the-original-trilogy'},
  'stormlight-archive': {name: 'Brandon Sanderson', source: 'https://www.brandonsanderson.com/pages/the-stormlight-archive-series'},
  'red-rising': {name: 'Pierce Brown', source: 'https://www.penguinrandomhouse.com/series/RRT/red-rising-series/'},
  'hercule-poirot': {name: 'Agatha Christie', source: 'https://www.agathachristie.com/en/news/2021/read-christie-2021'},
};
const extraNovelTitleSources = {
  'Season of Storms': 'https://www.hachettebookgroup.com/series/the-witcher/',
  'Crossroads of Ravens': 'https://prod-grasset-dev.hachettebookgroup.com/series/andrzej-sapkowski/the-witcher/',
  'The Chalice of the Gods': 'https://rickriordan.com/series/percy-jackson-and-the-olympians/',
  'Wrath of the Triple Goddess': 'https://rickriordan.com/series/percy-jackson-and-the-olympians/',
  'The Lost Hero': 'https://rickriordan.com/series/the-heroes-of-olympus/',
  'The Son of Neptune': 'https://rickriordan.com/series/the-heroes-of-olympus/',
  'The Mark of Athena': 'https://rickriordan.com/series/the-heroes-of-olympus/',
  'The House of Hades': 'https://rickriordan.com/series/the-heroes-of-olympus/',
  'The Blood of Olympus': 'https://rickriordan.com/series/the-heroes-of-olympus/',
  'Murder on the Orient Express': 'https://www.agathachristie.com/stories/murder-on-the-orient-express',
  'The Last Wish': 'https://www.hachettebookgroup.com/series/the-witcher/',
  'Sword of Destiny': 'https://prod-grasset-dev.hachettebookgroup.com/series/andrzej-sapkowski/the-witcher/',
};
const proposedBookSources = {
  'halo': () => 'https://www.halowaypoint.com/news/official-halo-book-guide',
  'uncharted': () => 'https://www.penguinrandomhouse.biz/libraries/pdfs/RandomRevFall11.pdf',
  'assassins-creed': () => 'https://www.penguin.co.uk/series/ASSCRE/assassins-creed',
  'gears-of-war': title => ['Gears of War: Aspho Fields', "Gears of War: Jacinto's Remnant", 'Gears of War: Anvil Gate', 'Gears of War: Bloodlines', 'Gears of War: Ephyra Rising'].includes(title) ? 'https://www.penguinrandomhouse.com/series/ZGW/gears-of-war/' : undefined,
  'devil-may-cry': title => title === 'Devil May Cry 5: Before the Nightmare' ? 'https://www.kadokawa.co.jp/product/321812000519/' : undefined,
  'god-of-war': title => title === 'God of War (2018 Novel)' ? 'https://titanbooks.com/9741-god-of-war-the-official-novelization/' : 'https://www.penguinrandomhouse.com/series/A5E/god-of-war/',
  'spider-man-insomniac': title => title === "Marvel's Spider-Man: Hostile Takeover" ? 'https://titanbooks.com/catalog/fiction/gaming/?page=7' : undefined,
};
const bookDetails = {
  'God of War (2010 Novel)': {source_url: 'https://www.penguinrandomhouse.com/books/174353/god-of-war-by-matthew-stover-and-robert-e-vardeman/', creators: [{name: 'Matthew Stover', role: 'Author'}, {name: 'Robert E. Vardeman', role: 'Author'}]},
  'God of War II (Novel)': {source_url: 'https://www.penguinrandomhouse.com/books/7889/god-of-war-ii-by-robert-e-vardeman/', creators: [{name: 'Robert E. Vardeman', role: 'Author'}]},
  'God of War (2018 Novel)': {source_url: 'https://titanbooks.com/9741-god-of-war-the-official-novelization/', creators: [{name: 'J. M. Barlog', role: 'Author'}]},
  'Uncharted: The Fourth Labyrinth': {source_url: 'https://www.penguinrandomhouse.biz/libraries/pdfs/RandomRevFall11.pdf', creators: [{name: 'Christopher Golden', role: 'Author'}]},
  "Gears of War: Coalition's End": {source_url: 'https://www.karentraviss.com/books_and_stuff/game_based_books/index.html', creators: [{name: 'Karen Traviss', role: 'Author'}]},
  'Gears of War: Aspho Fields': {source_url: 'https://www.karentraviss.com/books_and_stuff/game_based_books/index.html', creators: [{name: 'Karen Traviss', role: 'Author'}]},
  "Gears of War: Jacinto's Remnant": {source_url: 'https://www.karentraviss.com/books_and_stuff/game_based_books/index.html', creators: [{name: 'Karen Traviss', role: 'Author'}]},
  'Gears of War: Anvil Gate': {source_url: 'https://www.karentraviss.com/books_and_stuff/game_based_books/index.html', creators: [{name: 'Karen Traviss', role: 'Author'}]},
  'Gears of War: The Slab': {source_url: 'https://www.karentraviss.com/books_and_stuff/game_based_books/index.html', creators: [{name: 'Karen Traviss', role: 'Author'}]},
  'Gears of War: Ascendance': {source_url: 'https://titanbooks.com/blog/titan-books-announce-new-gears-of-war-companion-titles/', creators: [{name: 'Jason M. Hough', role: 'Author'}]},
  'Gears of War: Bloodlines': {source_url: 'https://titanbooks.com/70327-gears-of-war-bloodlines/', creators: [{name: 'Jason M. Hough', role: 'Author'}]},
  'Gears of War: Ephyra Rising': {source_url: 'https://titanbooks.com/70446-gears-of-war-ephyra-rising/', creators: [{name: 'Michael A. Stackpole', role: 'Author'}]},
  'Fable: The Balverine Order': {source_url: 'https://peterdavid.net/bibliography/', creators: [{name: 'Peter David', role: 'Author'}]},
  'Fable: Blood Ties': {source_url: 'https://www.penguinrandomhouse.com/books/308299/fable-blood-ties-by-peter-david/', creators: [{name: 'Peter David', role: 'Author'}]},
  'Fable: Edge of the World': {source_url: 'https://titanbooks.com/6831-fable-edge-of-the-world/', creators: [{name: 'Christie Golden', role: 'Author'}]},
  "Marvel's Spider-Man: Hostile Takeover": {source_url: 'https://titanbooks.com/catalog/fiction/gaming/?page=7', creators: [{name: 'David Liss', role: 'Author'}]},
  "Marvel's Spider-Man: Miles Morales - Wings of Fury": {source_url: 'https://titanbooks.com/70338-marvels-spider-man-miles-morales-wings-of-fury/', creators: [{name: 'Brittney Morris', role: 'Author'}]},
};
const haloAuthors = {'Halo: The Fall of Reach': 'Eric Nylund', 'Halo: The Flood': 'William C. Dietz', 'Halo: First Strike': 'Eric Nylund', 'Halo: Ghosts of Onyx': 'Eric Nylund', 'Halo: Contact Harvest': 'Joseph Staten', 'Halo: The Cole Protocol': 'Tobias Buckell'};
// Years are included only when the cited author page explicitly states them.
const extraNovelYears = {'Mistborn: The Final Empire': 2006, 'The Well of Ascension': 2007, 'The Hero of Ages': 2008};
// These URLs support the existence/names of the listed games, not a release
// year, rights claim or narrative continuity. Catalogue entries stay drafts.
const sportsSources = {
  'fifa-ea-sports-fc': title => ['EA Sports FC 24', 'EA Sports FC 25'].includes(title) ? 'https://www.ea.com/games/ea-sports-fc/fc-25/news/fc-25-release-dates' : title.startsWith('EA Sports FC') ? 'https://www.ea.com/games/library/simulation/sport-simulation' : 'https://www.ea.com/legal/service-updates/a-h',
  'pes-efootball': title => ({'eFootball PES 2021 SEASON UPDATE': 'https://www.konami.com/games/eu/en/products/pes2021/', 'Pro Evolution Soccer 2014': 'https://www.konami.com/games/eu/en/products/pes2014/', 'Pro Evolution Soccer 2015': 'https://www.konami.com/games/us/en/topics/26/', 'Pro Evolution Soccer 2016': 'https://www.konami.com/games/eu/en/products/pes2016/'})[title],
  'nba-2k': title => ['NBA 2K22', 'NBA 2K23', 'NBA 2K24'].includes(title) ? 'https://support.2k.com/hc/en-us/articles/33058906107667-2K-Online-Services-Status' : 'https://newsroom.2k.com/games',
  'nba-live': () => 'https://www.ea.com/es-es/ea-play/terms/service-games-updates',
  'wwe-2k': () => 'https://support.2k.com/hc/en-us/articles/33058906107667-2K-Online-Services-Status',
  'ea-sports-ufc': title => ['EA Sports UFC', 'EA Sports UFC 2'].includes(title) ? 'https://www.ea.com/es-es/ea-play/terms/service-games-updates' : 'https://help.ea.com/en/articles/ufc/report-a-player/',
  'madden-nfl': title => title === 'Madden NFL 21' ? 'https://ir.ea.com/files/doc_financials/2021/q1/Q1-FY21-Earnings-Release-Final.pdf' : 'https://www.ea.com/legal/service-updates/i-q',
  'ea-sports-nhl': title => ['NHL 22', 'NHL 23', 'NHL 24', 'NHL 25', 'NHL 26'].includes(title) ? 'https://forums.ea.com/category/nhl-en/' : 'https://www.ea.com/es-es/ea-play/terms/service-games-updates',
  'mlb-the-show': title => ['MLB The Show 24', 'MLB The Show 25'].includes(title) ? 'https://blog.playstation.com/2024/11/21/first-details-on-mlb-the-show-25-plus-looking-towards-the-future-of-mlb-the-show/' : 'https://blog.playstation.com/tag/mlb-the-show/',
  'pga-tour-2k': title => title === 'PGA TOUR 2K23' ? 'https://newsroom-uk.2k.com/games/' : 'https://newsroom.2k.com/games',
  'topspin': () => 'https://newsroom.2k.com/games',
  'f1-games': title => title === 'F1 25' ? 'https://www.ea.com/games/library/simulation/sport-simulation' : 'https://www.ea.com/legal/service-updates/a-h',
};
// Release years below are explicitly stated by the cited pages, not inferred
// from an annual edition's number. Other editions stay undated.
const sportsYears = {
  'eFootball PES 2021 SEASON UPDATE': 2020,
  'Pro Evolution Soccer 2014': 2013, 'Pro Evolution Soccer 2015': 2014,
  'NBA 2K22': 2021, 'NBA 2K23': 2022, 'NBA 2K24': 2023,
  'WWE 2K23': 2023, 'WWE 2K24': 2024, 'WWE 2K25': 2025, 'WWE 2K26': 2026,
};
const catalogueSources = {
  'the-legend-of-zelda': title => title === 'The Legend of Zelda: Four Swords' ? 'https://zelda.nintendo.com/about/' : 'https://www.nintendo.com/us/explore/characters/zelda/history/',
  'half-life': title => ({'Half-Life': 'https://store.steampowered.com/app/70/HalfLife/', 'Half-Life: Opposing Force': 'https://store.steampowered.com/app/50/HalfLife_Opposing_Force/', 'Half-Life: Blue Shift': 'https://store.steampowered.com/app/130/HalfLife_Blue_Shift/', 'Half-Life 2': 'https://store.steampowered.com/app/220/HalfLife_2/', 'Half-Life 2: Episode One': 'https://store.steampowered.com/oldnews/?appids=70%2C220%2C380%2C420&feed=steam_announce', 'Half-Life 2: Episode Two': 'https://store.steampowered.com/oldnews/?appids=70%2C220%2C380%2C420&feed=steam_announce', 'Half-Life: Alyx': 'https://store.steampowered.com/app/546560/HalfLife_Alyx/'})[title],
  'portal': title => title === 'Portal' ? 'https://store.steampowered.com/app/400/Portal/' : 'https://store.steampowered.com/app/620/Portal_2/',
  'counter-strike': title => title === 'Counter-Strike: Global Offensive' ? 'https://store.steampowered.com/app/730/' : undefined,
  'god-of-war': title => title === 'God of War: Betrayal' ? undefined : 'https://www.playstation.com/en-us/god-of-war/',
  'uncharted': title => title === 'Uncharted: Fight for Fortune' || title === 'Uncharted: Golden Abyss' ? 'https://blog.playstation.com/archive/2012/11/19/introducing-uncharted-fight-for-fortune-for-ps-vita/' : undefined,
  'horizon': () => 'https://www.playstation.com/en-nz/horizon/',
  'last-of-us': title => title === 'The Last of Us: Left Behind' ? 'https://blog.playstation.com/archive/2015/05/12/the-last-of-us-left-behind-available-now-as-a-standalone-download' : 'https://www.playstation.com/en-us/the-last-of-us/',
  'assassins-creed': title => title === "Assassin's Creed Shadows" ? 'https://store.ubisoft.com/us/search?q=Assassin%27s+Creed' : 'https://news.ubisoft.com/en-au/article/6ceMaQ0MpYMPeN1mJxXlLF/how-to-play-the-assassins-creed-games-in-order',
  'grand-theft-auto': title => title === 'Grand Theft Auto VI' ? 'https://www.rockstargames.com/newswire/article/39akk424a9oo53/grand-theft-auto-vi-now-available' : undefined,
  'the-witcher': title => title === 'The Witcher IV' ? 'https://www.thewitcher.com/us/en/news/51115/the-witcher-iv-cinematic-reveal-trailer' : undefined,
  'gears-of-war': title => title === 'Gears of War: E-Day' ? 'https://www.gearsofwar.com/en-us/news/emergence-begins-tomorrow/' : undefined,
  'fable': title => title === 'Fable (2027)' ? 'https://www.xbox.com/en-US/games/fable' : undefined,
  'elden-ring': title => title === 'Elden Ring Nightreign' ? 'https://en.bandainamcoent.eu/elden-ring/news/fromsoftware-and-bandai-namco-reveal-elden-ring-nightreign' : title === 'Elden Ring: Shadow of the Erdtree' ? 'https://www.bandainamcoent.com/games/elden-ring/media/8621' : undefined,
};
const catalogueNotes = {
  'Counter-Strike: Global Offensive': {en: 'Counter-Strike 2 was distributed as an upgrade to CS:GO; these are catalogued as distinct releases.', es: 'Counter-Strike 2 se distribuyó como actualización de CS:GO; se catalogan como lanzamientos distintos.'},
  'Half-Life 2: Episode One': {en: 'Originally released separately; now included with Half-Life 2 on Steam.', es: 'Publicado originalmente por separado; ahora incluido con Half-Life 2 en Steam.'},
  'Half-Life 2: Episode Two': {en: 'Originally released separately; now included with Half-Life 2 on Steam.', es: 'Publicado originalmente por separado; ahora incluido con Half-Life 2 en Steam.'},
  'LEGO Horizon Adventures': {en: 'A LEGO reimagining; its continuity is not assumed to be the same as the main games.', es: 'Reinterpretación de LEGO; no se presupone que comparta continuidad con los juegos principales.'},
  'DmC: Devil May Cry': {en: 'A reboot, catalogued separately from the original games’ continuity.', es: 'Reinicio catalogado por separado de la continuidad de los juegos originales.'},
  'Fable (2027)': {en: 'Announced for 2027; its continuity with earlier games is not assumed.', es: 'Anunciado para 2027; no se presupone su continuidad con juegos anteriores.'},
  'Elden Ring Nightreign': {en: 'Set in a parallel universe to Elden Ring, according to the publisher.', es: 'Ambientado en un universo paralelo a Elden Ring, según la editorial.'},
  'Elden Ring: Shadow of the Erdtree': {en: 'Expansion; requires the base game.', es: 'Expansión; requiere el juego base.'},
  'The Last of Us: Left Behind': {en: 'Story expansion, also released as a standalone download.', es: 'Expansión narrativa, también publicada como descarga independiente.'},
};
const catalogueFacts = {
  'Grand Theft Auto VI': {release_year: 2026},
  'Gears of War: E-Day': {release_year: 2026},
  'God of War Sons of Sparta': {release_year: 2026},
  'God of War (2018)': {release_year: 2018},
  'Fable (2027)': {release_year: 2027, release_status: 'announced'},
  'The Witcher IV': {release_status: 'announced'},
  'The Last of Us: Left Behind': {work_kind: 'expansion'},
  'Elden Ring: Shadow of the Erdtree': {work_kind: 'expansion'},
};
// Only individually sourced facts; all other fields remain unknown pending review.
const facts = {
  'game--super-mario--1': {release_year: 1985, source_url: 'https://www.nintendo.com/us/explore/characters/mario/history/'},
  'game--minecraft--1': {release_year: 2009, release_note: {en: 'First public version: 2009; full release: 2011.', es: 'Primera versión pública: 2009; lanzamiento completo: 2011.'}, source_url: 'https://www.minecraft.net/en-us/about-minecraft'},
  'game--street-fighter--3': {release_year: 1997, source_url: 'https://static.capcom.com/streetfighter/manuals/SFIV_TM_SE_02252009_SML.pdf'},
  'game--counter-strike--3': {release_year: 2004, developer: 'Valve', source_url: 'https://store.steampowered.com/app/240/CounterStrike_Source/'},
  'game--super-mario--2': {release_year: 1988, source_url: 'https://www.nintendo.com/us/explore/characters/mario/history/'},
  'game--super-mario--3': {release_year: 1988, source_url: 'https://www.nintendo.com/jp/character/mario/en/history/smb3/index.html'},
  'game--super-mario--4': {release_year: 1990, source_url: 'https://www.nintendo.com/jp/character/mario/history/world/index.html'},
  'game--sonic--1': {release_year: 1991, source_url: 'https://manuals.sega.com/origins/en/?pid=1'},
  'game--sonic--3': {release_year: 1994, source_url: 'https://manuals.sega.com/wp-content/uploads/2022/06/SM_Sonic_Origin_En_220617.pdf'},
  'game--resident-evil--2': {release_year: 1998, source_url: 'https://game.capcom.com/residentevil/it/re-history.html'},
  'game--god-of-war--1': {release_year: 2005, source_url: 'https://blog.playstation.com/2026/02/12/god-of-war-greek-trilogy-remake-in-development-god-of-war-sons-of-sparta-out-now/'},
  'game--tomb-raider--1': {release_year: 1996, source_url: 'https://blog.playstation.com/2023/09/14/tomb-raider-i-iii-remastered-launches-feb-14-on-ps4-ps5/'},
  'game--metal-gear--1': {release_year: 1987, source_url: 'https://www.konami.com/games/eu/en/topics/17164/'},
  'game--mortal-kombat--1': {release_year: 1992, source_url: 'https://blog.playstation.com/2022/10/07/ed-boon-talks-30-years-of-mortal-kombat/'},
  'game--mortal-kombat--2': {release_year: 1993, source_url: 'https://blog.playstation.com/?p=405478'},
  'game--mortal-kombat--3': {release_year: 1995, source_url: 'https://blog.playstation.com/?p=405478'},
  'game--final-fantasy--3': {release_year: 1990, source_url: 'https://eu.finalfantasy.com/news/971'},
  'game--street-fighter--2': {release_year: 1991, source_url: 'https://captown.capcom.com/en/classic_games/23'},
  'game--castlevania--1': {release_year: 1986, source_url: 'https://www.konami.com/games/castlevania/us/en-us/history'},
  'game--monster-hunter--1': {release_year: 2004, source_url: 'https://media.netflix.com/en/only-on-netflix/81346827'},
  'game--grand-theft-auto--7': {release_year: 2013, developer: 'Rockstar North', source_url: 'https://www.rockstargames.com/newswire/article/o349k552518949/grand-theft-auto-v-now-available.html'},
  'game--avatar-cameron--2': {release_year: 2023, developer: 'Massive Entertainment', platforms: ['PC', 'PlayStation 5', 'Xbox Series X|S'], source_url: 'https://store.ubisoft.com/us/avatar--frontiers-of-pandora-tm-/60c30ca40d253c1914049e93.html'},
  'game--minecraft--3': {release_year: 2020, developer: 'Mojang Studios', platforms: ['PC', 'Xbox One', 'Nintendo Switch', 'PlayStation 4'], source_url: 'https://news.xbox.com/en-us/2020/05/26/minecraft-dungeons-available-now/'},
  'game--minecraft--4': {release_year: 2023, developer: 'Mojang Studios · Blackbird Interactive', platforms: ['PC', 'Xbox One', 'Xbox Series X|S'], source_url: 'https://news.xbox.com/en-us/2023/01/25/minecraft-legends-releases-april-18/'},
  'novel--wizarding-world--1': {release_year: 1997, source_url: 'https://www.bloomsbury.com/uk/author/jk-rowling/'},
  'novel--wizarding-world--2': {release_year: 1998, source_url: 'https://www.harrypotter.com/news/new-hogwarts-house-editions-of-chamber-of-secrets-to-be-published-this-summer'},
  'novel--wizarding-world--4': {release_year: 2000, source_url: 'https://www.harrypotter.com/features/back-to-hogwarts-gift-guide-2025'},
  'novel--wizarding-world--7': {release_year: 2007, source_url: 'https://www.bloomsbury.com/uk/author/jk-rowling/'},
  'novel--hunger-games--5': {release_year: 2025, source_url: 'https://www.suzannecollinsbooks.com/works.htm'},
  'novel--middle-earth--1': {release_year: 1937, source_url: 'https://www.tolkienestate.com/writing/john-d-rateliff-the-hobbit/'},
  'novel--middle-earth--2': {release_year: 1954, source_url: 'https://www.tolkienestate.com/life/timeline-1950-2018/'},
  'novel--middle-earth--3': {release_year: 1954, source_url: 'https://www.tolkienestate.com/life/timeline-1950-2018/'},
  'novel--middle-earth--4': {release_year: 1955, source_url: 'https://www.tolkienestate.com/life/timeline-1950-2018/'},
  'novel--warcraft--1': {creators: [{name: 'Christie Golden', role: 'Author'}], source_url: 'https://worldofwarcraft.blizzard.com/en-gb/media/book/arthas-rise-of-the-lich-king'},
  'novel--warcraft--2': {creators: [{name: 'Christie Golden', role: 'Author'}], source_url: 'https://worldofwarcraft.blizzard.com/en-us/media/book/the-shattering'},
  'novel--warcraft--3': {creators: [{name: 'Richard A. Knaak', role: 'Author'}], source_url: 'https://worldofwarcraft.blizzard.com/en-gb/media/book/wolfheart'},
  'novel--warcraft--4': {release_year: 2014, creators: [{name: 'Christie Golden', role: 'Author'}], source_url: 'https://worldofwarcraft.blizzard.com/en-us/news/14014200/le-nouveau-roman-de-christie-golden-crimes-de-guerre'},
  'novel--warcraft--5': {creators: [{name: 'Christie Golden', role: 'Author'}], source_url: 'https://worldofwarcraft.blizzard.com/en-gb/media/book/before-the-storm'},
};
for (const [filename, format, groups] of [['games', 'video_game', games], ['novels', 'novel', novels]]) {
  // IDs are already used by deep links, uploads and database imports. Preserve
  // them across reordering; never recycle a removed work's identifier.
  const previous = await readFile(`public/data/media_${filename}_seed.json`, 'utf8').then(JSON.parse).catch(error => {
    if (error.code === 'ENOENT') return null;
    throw error;
  });
  const oldMemberships = new Map();
  for (const row of previous?.memberships ?? []) if (!oldMemberships.has(row.work_id)) oldMemberships.set(row.work_id, row.franchise_id);
  const existing = new Map((previous?.works ?? []).filter(row => row.format === format || (filename === 'novels' && row.format === 'story_collection')).map(row => [`${oldMemberships.get(row.id)}\0${row.title}`, row.id]));
  const used = new Set((previous?.works ?? []).map(row => row.id));
  const retained = new Set();
  const seed = {schema_version: 1, metadata: {status: 'needs_review', coverage: 'Initial provisional selection; not comprehensive', sources: ['https://www.callofduty.com/en/store/games', 'https://www.avatar.com/games/', 'https://www.thewitcher.com/us/en/classics', 'https://www.ea.com/news/ea-sports-fc']}, franchises: [], works: [], memberships: []};
  for (const [franchise, name, titles] of groups) {
    seed.franchises.push({id: franchise, name, review_status: 'needs_review'});
    titles.forEach(title => {
      const key = `${franchise}\0${title}`;
      let id = existing.get(key);
      if (!id) {
        let next = 1;
        const prefix = `${filename === 'games' ? 'game' : 'novel'}--${franchise}--`;
        while (used.has(`${prefix}${next}`)) next++;
        id = `${prefix}${next}`;
        used.add(id);
      }
      if (retained.has(id)) throw new Error(`Duplicate work: ${title} in ${franchise}`);
      retained.add(id);
      const author = filename === 'novels' && franchise === 'wizarding-world' ? {name: 'J.K. Rowling', source: 'https://www.bloomsbury.com/uk/author/jk-rowling/'} : filename === 'novels' && franchise === 'percy-jackson' ? {name: 'Rick Riordan', source: 'https://rickriordan.com/series/percy-jackson-and-the-olympians/'} : filename === 'novels' && franchise === 'hunger-games' ? {name: 'Suzanne Collins', source: 'https://www.suzannecollinsbooks.com/works.htm'} : filename === 'novels' && franchise === 'game-of-thrones' ? {name: 'George R. R. Martin', source: 'https://georgerrmartin.com/bibliography/'} : filename === 'novels' && franchise === 'dune' ? {name: 'Frank Herbert', source: 'https://www.penguinrandomhouse.com/authors/12693/frank-herbert/'} : filename === 'novels' && franchise === 'middle-earth' ? {name: 'J.R.R. Tolkien', source: 'https://www.tolkienestate.com/writing/the-lord-of-the-rings/'} : filename === 'novels' && franchise === 'the-witcher' ? {name: 'Andrzej Sapkowski', source: 'https://www.hachettebookgroup.com/series-list/andrzej-sapkowskis-witcher-series/'} : filename === 'novels' && franchise === 'halo' ? {name: haloAuthors[title], source: 'https://www.halowaypoint.com/news/official-halo-book-guide'} : filename === 'novels' && franchise === 'assassins-creed' ? {name: 'Oliver Bowden', source: 'https://www.penguin.co.uk/series/ASSCRE/assassins-creed'} : filename === 'novels' ? extraNovelSources[franchise] : null;
      const sportsSource = filename === 'games' ? sportsSources[franchise]?.(title) ?? catalogueSources[franchise]?.(title) : undefined;
      const proposedSource = filename === 'novels' ? proposedBookSources[franchise]?.(title) : undefined;
      const workFormat = filename === 'novels' && franchise === 'the-witcher' && ['The Last Wish', 'Sword of Destiny'].includes(title) ? 'story_collection' : format;
      seed.works.push({id, title, format: workFormat, release_year: filename === 'games' ? sportsYears[title] ?? null : extraNovelYears[title] ?? null, review_status: 'needs_review', source_ids: [], ...(sportsSource || proposedSource ? {source_url: sportsSource ?? proposedSource} : {}), ...(filename === 'games' && catalogueNotes[title] ? {release_note: catalogueNotes[title]} : {}), ...(filename === 'games' ? catalogueFacts[title] ?? {} : {}), ...(author ? {creators: [{name: author.name, role: 'Author'}], source_url: extraNovelTitleSources[title] ?? author.source} : {}), ...(filename === 'novels' ? bookDetails[title] ?? {} : {}), ...facts[id]});
      seed.memberships.push({id: `membership--${id}`, work_id: id, franchise_id: franchise, continuity_id: null, review_status: 'needs_review', source_ids: []});
    });
  }
  for (const id of existing.values()) if (!retained.has(id)) throw new Error(`Refusing to remove or rename ${id}; review links and data before changing its identity`);
  if (filename === 'games') {
    // Keep the historical Spider-Man IDs while exposing Insomniac's distinct
    // game universe as an additional, explicitly scoped franchise.
    seed.franchises.push({id: 'spider-man-insomniac', name: "Marvel's Spider-Man (Insomniac)", review_status: 'needs_review'});
    for (const id of ['game--spider-man--1', 'game--spider-man--2', 'game--spider-man--3']) {
      if (!seed.works.some(row => row.id === id)) throw new Error(`Missing Insomniac game ${id}`);
      seed.memberships.push({id: `membership--insomniac--${id}`, work_id: id, franchise_id: 'spider-man-insomniac', continuity_id: null, review_status: 'needs_review', source_ids: []});
    }
    for (const [id, title, year] of [['film--avatar-cameron--2009', 'Avatar', 2009], ['film--avatar-the-way-of-water--2022', 'Avatar: The Way of Water', 2022], ['film--avatar-fire-and-ash--2025', 'Avatar: Fire and Ash', 2025]]) {
      seed.works.push({id, title, format: 'film', release_year: year, review_status: 'needs_review', source_ids: ['https://www.avatar.com/movies/']});
      seed.memberships.push({id: `membership--${id}`, work_id: id, franchise_id: 'avatar-cameron', continuity_id: null, review_status: 'needs_review', source_ids: []});
    }
  }
  await writeFile(`public/data/media_${filename}_seed.json`, `${JSON.stringify(seed, null, 2)}\n`);
}
