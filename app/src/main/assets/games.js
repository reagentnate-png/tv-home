/* Couch games for TV Home, played with the remote: Trivia Night, Back to the TV,
 * Would You Rather and Memory Match. Everything runs on the TV; no accounts, no phones. */
(function () {
  "use strict";

  // ---------------- Content ----------------
  var TRIVIA = [
    ["Space", "What is the largest planet in our solar system?", ["Jupiter", "Saturn", "Neptune", "Earth"], "Jupiter is more than twice as massive as all the other planets combined."],
    ["Space", "Which planet is known as the Red Planet?", ["Mars", "Venus", "Mercury", "Jupiter"], "Iron oxide (rust) in its soil gives Mars its color."],
    ["Space", "Which planet is closest to the Sun?", ["Mercury", "Venus", "Earth", "Mars"], "Mercury orbits the Sun in just 88 days."],
    ["Space", "Which planet has the most famous rings?", ["Saturn", "Uranus", "Jupiter", "Mars"], "All four giant planets have rings, but Saturn's are by far the brightest."],
    ["Space", "In what year did people first walk on the Moon?", ["1969", "1965", "1972", "1959"], "Neil Armstrong and Buzz Aldrin landed with Apollo 11 in July 1969."],
    ["Geography", "Which ocean is the largest?", ["Pacific", "Atlantic", "Indian", "Arctic"], "The Pacific covers about a third of Earth's surface."],
    ["Geography", "What is the capital of Canada?", ["Ottawa", "Toronto", "Vancouver", "Montreal"], "Ottawa sits on the border of Ontario and Quebec."],
    ["Geography", "What is the capital of Japan?", ["Tokyo", "Kyoto", "Osaka", "Seoul"], "Tokyo became the capital in 1868; Kyoto held the title before that."],
    ["Geography", "How many continents are there?", ["7", "5", "6", "8"], "Africa, Antarctica, Asia, Australia, Europe, North America and South America."],
    ["Geography", "What is the tallest mountain above sea level?", ["Mount Everest", "K2", "Denali", "Kilimanjaro"], "Everest stands about 29,032 feet (8,849 m) tall."],
    ["Geography", "What is the largest desert in the world?", ["Antarctica", "Sahara", "Gobi", "Arabian"], "A desert is defined by low precipitation, and Antarctica gets very little."],
    ["Geography", "What is the largest U.S. state by area?", ["Alaska", "Texas", "California", "Montana"], "Alaska is more than twice the size of Texas."],
    ["Geography", "Which country is home to the kangaroo?", ["Australia", "New Zealand", "South Africa", "Brazil"], "Kangaroos are found naturally only in Australia (and nearby New Guinea for tree kangaroos)."],
    ["Geography", "What is the main language spoken in Brazil?", ["Portuguese", "Spanish", "French", "English"], "Brazil was a Portuguese colony until 1822."],
    ["Geography", "In which city is the Golden Gate Bridge?", ["San Francisco", "Los Angeles", "Seattle", "Portland"], "It opened in 1937 and spans the Golden Gate strait."],
    ["Geography", "Which U.S. state is called the Sunshine State?", ["Florida", "California", "Arizona", "Hawaii"], "Florida adopted the nickname officially in 1970."],
    ["Michigan", "Which Great Lake lies entirely within the United States?", ["Lake Michigan", "Lake Superior", "Lake Huron", "Lake Erie"], "The other four Great Lakes are shared with Canada."],
    ["Michigan", "Detroit's famous nickname is…", ["Motor City", "Windy City", "Steel City", "Music City"], "Windy City is Chicago, Steel City is Pittsburgh, Music City is Nashville."],
    ["Michigan", "Mackinac Island is famous for banning what?", ["Cars", "Bicycles", "Horses", "Boats"], "Cars have been banned there since 1898; people get around by bike, horse and foot."],
    ["Michigan", "In what year was Ford Motor Company founded?", ["1903", "1896", "1913", "1921"], "Henry Ford and a group of investors founded it in June 1903."],
    ["Michigan", "Michigan is the only state made up of two…", ["Peninsulas", "Islands", "Mountain ranges", "Deserts"], "The Upper and Lower Peninsulas are joined by the Mackinac Bridge."],
    ["Science", "What gas do plants take in from the air to make food?", ["Carbon dioxide", "Oxygen", "Nitrogen", "Helium"], "Plants use carbon dioxide, water and sunlight in photosynthesis."],
    ["Science", "What is the hardest natural substance?", ["Diamond", "Gold", "Iron", "Quartz"], "Diamond is pure carbon arranged in a very strong crystal."],
    ["Science", "What is water's freezing point in Fahrenheit?", ["32°F", "0°F", "212°F", "100°F"], "32°F is 0°C. Water boils at 212°F."],
    ["Science", "Which vitamin does your body make from sunlight?", ["Vitamin D", "Vitamin C", "Vitamin A", "Vitamin B12"], "Skin makes vitamin D when exposed to UVB light."],
    ["Science", "How many bones are in the adult human body?", ["206", "106", "306", "186"], "Babies are born with around 270; some fuse as we grow."],
    ["Science", "Which element has the symbol O?", ["Oxygen", "Gold", "Osmium", "Oganesson"], "Gold's symbol is Au, from the Latin aurum."],
    ["Science", "What does a thermometer measure?", ["Temperature", "Air pressure", "Humidity", "Wind speed"], "Air pressure is measured with a barometer."],
    ["Animals", "What is the tallest animal?", ["Giraffe", "Elephant", "Ostrich", "Moose"], "Adult giraffes can be about 18 feet tall."],
    ["Animals", "What is the largest animal that has ever lived?", ["Blue whale", "African elephant", "Megalodon", "Brachiosaurus"], "Blue whales can be about 100 feet long."],
    ["Animals", "What is the fastest land animal?", ["Cheetah", "Lion", "Pronghorn", "Greyhound"], "Cheetahs can sprint at about 60 mph in short bursts."],
    ["Animals", "How many legs does a spider have?", ["8", "6", "10", "12"], "Insects have six legs; spiders are arachnids, not insects."],
    ["Animals", "What is a baby kangaroo called?", ["Joey", "Cub", "Kit", "Calf"], "A newborn joey is about the size of a jelly bean."],
    ["Animals", "Which bird is a traditional symbol of peace?", ["Dove", "Eagle", "Swan", "Owl"], "A white dove, often with an olive branch."],
    ["Numbers", "How many sides does a hexagon have?", ["6", "5", "7", "8"], "Honeycomb cells are hexagons."],
    ["Numbers", "How many minutes are in a day?", ["1,440", "1,240", "1,600", "1,140"], "24 hours × 60 minutes = 1,440."],
    ["Numbers", "How many hours are in a week?", ["168", "144", "176", "160"], "7 days × 24 hours = 168."],
    ["Numbers", "What is the smallest prime number?", ["2", "1", "3", "0"], "1 isn't prime; 2 is the only even prime."],
    ["Numbers", "What is the square root of 144?", ["12", "14", "11", "16"], "12 × 12 = 144."],
    ["Numbers", "How many days are in a leap year?", ["366", "365", "364", "367"], "February gets a 29th day."],
    ["Numbers", "How many cups are in a gallon?", ["16", "8", "12", "4"], "4 quarts per gallon, 4 cups per quart."],
    ["Arts", "Who painted the Mona Lisa?", ["Leonardo da Vinci", "Michelangelo", "Raphael", "Vincent van Gogh"], "It hangs in the Louvre in Paris."],
    ["Arts", "How many keys does a standard piano have?", ["88", "76", "72", "96"], "52 white keys and 36 black keys."],
    ["Arts", "How many strings does a standard guitar have?", ["6", "4", "5", "7"], "A bass guitar usually has four."],
    ["Arts", "Mixing blue and yellow paint makes…", ["Green", "Purple", "Orange", "Brown"], "Red and blue make purple; red and yellow make orange."],
    ["World", "The Statue of Liberty was a gift from which country?", ["France", "England", "Spain", "Italy"], "It was dedicated in New York Harbor in 1886."],
    ["World", "In which country did the ancient Olympic Games begin?", ["Greece", "Italy", "Egypt", "Turkey"], "They were held at Olympia starting in 776 BC."],
    ["World", "Which language has the most native speakers?", ["Mandarin Chinese", "English", "Spanish", "Hindi"], "English has the most total speakers when second-language speakers are counted."],
    ["Food", "What is the main ingredient in guacamole?", ["Avocado", "Tomato", "Lime", "Pepper"], "Guacamole comes from Mexico, where avocados have been eaten for thousands of years."],
    ["Food", "What do bees make from flower nectar?", ["Honey", "Wax only", "Pollen", "Jam"], "It takes about two million flower visits to make a pound of honey."],
    ["Sports", "How many players does a soccer team have on the field?", ["11", "9", "10", "12"], "Ten outfield players and a goalkeeper."],
    ["Sports", "In hockey, scoring three goals in one game is called a…", ["Hat trick", "Triple play", "Grand slam", "Trifecta"], "Fans often celebrate by throwing hats onto the ice."],
    ["Holidays", "In the old carol, what is given on the first day of Christmas?", ["A partridge in a pear tree", "Two turtle doves", "Five gold rings", "A drummer drumming"], "The carol was first printed in England around 1780."],
    ["Holidays", "Which country is usually credited with starting the Christmas tree tradition?", ["Germany", "England", "Norway", "Canada"], "Decorated trees were popular in Germany centuries before spreading abroad."]
  ];

  var WORDS = {
    "Animals": ["Penguin", "Kangaroo", "Elephant", "Octopus", "Giraffe", "Squirrel", "Flamingo", "Turtle", "Owl", "Shark", "Monkey", "Bat", "Horse", "Frog", "Crab", "Peacock", "Snake", "Rabbit", "Bear", "Chicken", "Dolphin", "Camel", "Lobster", "Skunk", "Moose"],
    "Around the house": ["Toaster", "Vacuum", "Doorbell", "Pillow", "Bathtub", "Remote control", "Microwave", "Stairs", "Mirror", "Laundry basket", "Fridge", "Alarm clock", "Couch", "Lamp", "Blender", "Toothbrush", "Garage door", "Smoke detector", "Ceiling fan", "Mailbox", "Dishwasher", "Fireplace", "Rug", "Shower", "Window"],
    "Jobs": ["Firefighter", "Dentist", "Chef", "Pilot", "Teacher", "Plumber", "Astronaut", "Mail carrier", "Barber", "Lifeguard", "Farmer", "Magician", "Photographer", "Nurse", "Judge", "Real estate agent", "Mechanic", "Librarian", "Waiter", "Construction worker", "Doctor", "Painter", "Scientist", "Coach", "DJ"],
    "Actions": ["Juggling", "Brushing teeth", "Surfing", "Knitting", "Bowling", "Shoveling snow", "Yawning", "Hiccuping", "Skydiving", "Sneezing", "Fishing", "Mowing the lawn", "Ice skating", "Typing", "Tightrope walking", "Making a snowman", "Dancing", "Climbing a ladder", "Rowing a boat", "Wrapping a present", "Whistling", "Baking a cake", "Jump rope", "Taking a selfie", "Sleepwalking"],
    "Food": ["Pizza", "Spaghetti", "Pancakes", "Popcorn", "Taco", "Watermelon", "Ice cream", "Hot dog", "Pretzel", "Sushi", "Corn on the cob", "Cupcake", "Burrito", "Grilled cheese", "Banana", "Lemonade", "Bacon", "Coney dog", "Cotton candy", "Peanut butter", "Doughnut", "Salad", "Apple pie", "French fries", "Pickle"],
    "Holiday": ["Snowman", "Reindeer", "Candy cane", "Sleigh", "Mistletoe", "Gingerbread house", "Stocking", "Elf", "Snowball fight", "Hot cocoa", "Christmas lights", "Ugly sweater", "Wrapping paper", "Nutcracker", "Ornament", "Fireplace", "Caroling", "Snow angel", "Chimney", "Wreath", "New Year's countdown", "Mittens", "Icicle", "Sledding", "Fruitcake"],
    "Places": ["Beach", "Airport", "Library", "Zoo", "Hospital", "Movie theater", "Gas station", "Bowling alley", "Farm", "Castle", "Grocery store", "Campground", "Museum", "Water park", "Gym", "Bakery", "Car wash", "Ski hill", "Haunted house", "Space station", "Barber shop", "Stadium", "Lighthouse", "Island", "Train station"]
  };

  var WYR = [
    ["Always be 10 minutes early", "Always be 10 minutes late"],
    ["Have a pet dragon", "Have a pet unicorn"],
    ["Live where it's always summer", "Live where it's always winter"],
    ["Be able to fly", "Be able to read minds"],
    ["Eat only pizza for a year", "Never eat pizza again"],
    ["Live in a treehouse", "Live on a houseboat"],
    ["Have a rewind button for your life", "Have a pause button for your life"],
    ["Be a famous singer", "Be a famous chef"],
    ["Explore space", "Explore the deep ocean"],
    ["Never have to sleep", "Never have to eat"],
    ["Talk to animals", "Speak every human language"],
    ["Go back in time 100 years", "Jump ahead 100 years"],
    ["Have a personal chef", "Have a personal driver"],
    ["Win a trip around the world", "Win a dream house in your town"],
    ["Only whisper for a day", "Only shout for a day"],
    ["Be the funniest person in the room", "Be the smartest person in the room"],
    ["Have a robot that cleans", "Have a robot that cooks"],
    ["Live without music", "Live without movies"],
    ["Have breakfast for dinner every night", "Have dinner for breakfast every morning"],
    ["Be in a band", "Be on a sports team"],
    ["Camp in the woods for a week", "Stay in a fancy hotel for a night"],
    ["Have unlimited snow days", "Have unlimited beach days"],
    ["Be able to teleport anywhere", "Be able to stop time"],
    ["Ride a roller coaster", "Ride a hot air balloon"],
    ["Know the end of every movie before you watch", "Never be able to rewatch a movie"],
    ["Have a house with a slide", "Have a house with a secret room"],
    ["Be a kid again for a day", "Be 80 years old for a day"],
    ["Give up your phone for a month", "Give up dessert for a year"],
    ["Write a bestselling book", "Star in a hit movie"],
    ["Have a giant backyard", "Have an amazing view"],
    ["Live next door to your best friend", "Live next door to your favorite restaurant"],
    ["Only be able to sing", "Only be able to dance to get around"],
    ["Have a snowball fight", "Have a water balloon fight"],
    ["Meet your great-great-grandparents", "Meet your great-great-grandchildren"],
    ["Spend a day at a theme park", "Spend a day at a spa"],
    ["Be really good at one thing", "Be pretty good at everything"]
  ];

  var SYMBOLS = ["🍎", "🌙", "⭐", "🎈", "🐶", "🌻", "🎸", "🚗", "🐢", "🍩", "⚽", "🎁"];

  var GAMES = [
    { id: "trivia", name: "Trivia Night", glyph: "?", desc: "Teams take turns answering. Bragging rights only.", who: "1–4 teams" },
    { id: "behind", name: "Back to the TV", glyph: "⟲", desc: "One person sits facing away. Everyone else gives clues.", who: "3+ players" },
    { id: "wyr", name: "Would You Rather", glyph: "⇄", desc: "Pick a side, point, then defend it.", who: "Everyone" },
    { id: "memory", name: "Memory Match", glyph: "▦", desc: "Flip cards to find the pairs.", who: "1–2 players" },
    { id: "tune", name: "Name That Tune", glyph: "♪", desc: "The TV plays a classic melody. First to name it wins the point.", who: "1–4 teams" },
    { id: "bingo", name: "Bingo", glyph: "◎", desc: "The TV calls the numbers. Bring cards or draw your own.", who: "Everyone" },
    { id: "potato", name: "Hot Potato", glyph: "✸", desc: "Pass something around until the buzzer. Then answer fast.", who: "3+ players" },
    { id: "night", name: "Game night", glyph: "★", desc: "Teams, a running scoreboard and upbeat music all night.", who: "Turn it on" }
  ];

  // ---------------- Helpers ----------------
  function el(t, c, txt) { var e = document.createElement(t); if (c) e.className = c; if (txt != null) e.textContent = txt; return e; }
  function shuffle(a) { a = a.slice(); for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)); var x = a[i]; a[i] = a[j]; a[j] = x; } return a; }
  function store(k, v) { try { if (v === undefined) return JSON.parse(localStorage.getItem("tvhome.games." + k)); localStorage.setItem("tvhome.games." + k, JSON.stringify(v)); } catch (e) { return null; } }
  // Draw from a deck without repeats until all have been used, remembered across sessions.
  function draw(name, size, n) {
    var used = store("used." + name) || [], out = [], pool = [];
    for (var i = 0; i < size; i++) if (used.indexOf(i) < 0) pool.push(i);
    pool = shuffle(pool);
    while (out.length < n) {
      if (!pool.length) { used = []; pool = shuffle(Array.apply(null, { length: size }).map(function (_, i) { return i; })).filter(function (i) { return out.indexOf(i) < 0; }); if (!pool.length) break; }
      var x = pool.pop(); out.push(x); used.push(x);
    }
    store("used." + name, used);
    return out;
  }

  // ---------------- Shell ----------------
  var root = null, view = null, onExit = null, timers = [];
  function later(fn, ms) { var t = setTimeout(fn, ms); timers.push(t); return t; }
  function clearTimers() { timers.forEach(clearTimeout); timers = []; }

  function ensureRoot() {
    if (root) return;
    var css = document.createElement("style");
    css.textContent = [
      ".games{position:fixed;inset:0;z-index:12;display:none;background:var(--base);color:var(--ink);font-family:var(--sans)}",
      ".games.on{display:block;animation:fadein .35s ease}",
      ".games .shade{position:absolute;inset:0;background:rgba(5,3,10,.45)}",
      ".games .wrap{position:absolute;inset:0;padding:calc(var(--u)*4) calc(var(--u)*6);display:flex;flex-direction:column}",
      ".g-title{font-family:var(--serif);font-size:calc(var(--u)*3.4);font-weight:400}",
      ".g-sub{font-size:calc(var(--u)*1.35);color:var(--soft);margin-top:calc(var(--u)*.6)}",
      ".g-foot{margin-top:auto;display:flex;gap:calc(var(--u)*2.6);font-size:calc(var(--u)*1.1);color:var(--soft)}",
      ".g-hub{display:grid;grid-template-columns:repeat(4,1fr);gap:calc(var(--u)*1.6);margin-top:calc(var(--u)*2.6)}",
      ".g-hub .g-card{min-height:calc(var(--u)*15.5);padding:calc(var(--u)*1.8)}",
      ".g-hub .g-card .gl{font-size:calc(var(--u)*2.6)}.g-hub .g-card .nm{font-size:calc(var(--u)*1.6);margin-top:calc(var(--u)*1)}.g-hub .g-card .ds{font-size:calc(var(--u)*1.05)}",
      ".g-card.lit{border-color:var(--a);box-shadow:0 0 calc(var(--u)*2) rgba(255,154,98,.35)}",
      ".g-board{position:absolute;top:calc(var(--u)*1.4);right:calc(var(--u)*6);display:flex;gap:calc(var(--u)*.8);font-size:calc(var(--u)*1.05);z-index:3}",
      ".g-board span{padding:calc(var(--u)*.35) calc(var(--u)*1);border-radius:999px;background:rgba(255,154,98,.18);color:var(--ink)}",
      ".g-ball{font-family:var(--serif);font-size:calc(var(--u)*11);line-height:1;text-align:center;margin-top:calc(var(--u)*1)}",
      ".g-ball b{color:var(--a);font-weight:400;margin-right:calc(var(--u)*1.4)}",
      ".g-bgrid{display:grid;grid-template-columns:calc(var(--u)*3) repeat(15,1fr);gap:calc(var(--u)*.35);margin-top:calc(var(--u)*2.4);font-size:calc(var(--u)*1.1);text-align:center}",
      ".g-bgrid div{padding:calc(var(--u)*.4) 0;border-radius:calc(var(--u)*.4);background:rgba(255,255,255,.05);color:var(--faint)}",
      ".g-bgrid .h{background:none;color:var(--a);font-weight:700}.g-bgrid .on{background:rgba(255,154,98,.55);color:#fff;font-weight:700}",
      ".g-sbrow{display:flex;align-items:center;gap:calc(var(--u)*2);padding:calc(var(--u)*1.1) calc(var(--u)*2);border-radius:calc(var(--u)*1.1);background:rgba(255,255,255,.06);margin-top:calc(var(--u)*1);font-size:calc(var(--u)*1.8);border:2px solid transparent}",
      ".g-sbrow.focus{border-color:#fff;background:rgba(255,255,255,.14)}.g-sbrow .pts{margin-left:auto;font-variant-numeric:tabular-nums;font-weight:700}",
      ".g-buzz{animation:buzz .12s linear 8}@keyframes buzz{50%{transform:translateX(calc(var(--u)*.6))}}",
      ".g-card{flex:1;border-radius:calc(var(--u)*1.8);padding:calc(var(--u)*2.4);background:rgba(255,255,255,.07);border:1px solid rgba(255,255,255,.1);min-height:calc(var(--u)*24);display:flex;flex-direction:column;transition:transform .22s cubic-bezier(.2,.8,.2,1),background .22s,border-color .22s}",
      ".g-card.focus{transform:scale(1.05);background:rgba(255,255,255,.15);border-color:rgba(255,255,255,.6)}",
      ".g-card .gl{font-size:calc(var(--u)*3.6);line-height:1;opacity:.9}",
      ".g-card .nm{font-size:calc(var(--u)*1.9);font-weight:700;margin-top:calc(var(--u)*1.6)}",
      ".g-card .ds{font-size:calc(var(--u)*1.2);color:var(--soft);margin-top:calc(var(--u)*.7);line-height:1.4}",
      ".g-card .wh{margin-top:auto;font-size:calc(var(--u)*1);letter-spacing:.12em;text-transform:uppercase;color:var(--faint);font-weight:600}",
      ".g-pickrow{display:flex;gap:calc(var(--u)*1.2);margin-top:calc(var(--u)*3);flex-wrap:wrap}",
      ".g-pill{font-size:calc(var(--u)*1.5);font-weight:600;padding:calc(var(--u)*1) calc(var(--u)*2.2);border-radius:999px;background:rgba(255,255,255,.08);color:var(--soft);border:1px solid rgba(255,255,255,.1)}",
      ".g-pill.focus{background:var(--ink);color:#120c1c}",
      ".g-big{font-family:var(--serif);font-size:calc(var(--u)*4.4);line-height:1.15;margin-top:calc(var(--u)*2);max-width:92%}",
      ".g-chip{display:inline-block;font-size:calc(var(--u)*1.05);letter-spacing:.14em;text-transform:uppercase;font-weight:600;color:var(--soft)}",
      ".g-opts{display:grid;grid-template-columns:1fr 1fr;gap:calc(var(--u)*1.6);margin-top:calc(var(--u)*3.4)}",
      ".g-opt{font-size:calc(var(--u)*1.9);padding:calc(var(--u)*1.6) calc(var(--u)*2);border-radius:calc(var(--u)*1.2);background:rgba(255,255,255,.08);border:2px solid rgba(255,255,255,.1);transition:transform .18s,background .18s}",
      ".g-opt b{display:inline-block;width:1.6em;color:var(--faint)}",
      ".g-opt.focus{background:rgba(255,255,255,.2);border-color:#fff;transform:scale(1.02)}",
      ".g-opt.right{background:rgba(70,190,110,.5);border-color:#8ef0ad}",
      ".g-opt.wrong{background:rgba(220,80,80,.45);border-color:#ff9c8f}",
      ".g-expl{margin-top:calc(var(--u)*2);font-size:calc(var(--u)*1.45);color:var(--soft);min-height:1.5em}",
      ".g-score{display:flex;gap:calc(var(--u)*1.4)}",
      ".g-team{font-size:calc(var(--u)*1.2);padding:calc(var(--u)*.6) calc(var(--u)*1.4);border-radius:999px;background:rgba(255,255,255,.07);color:var(--soft)}",
      ".g-team.on{background:var(--ink);color:#120c1c;font-weight:700}",
      ".g-head{display:flex;justify-content:space-between;align-items:center}",
      ".g-word{font-family:var(--serif);font-size:calc(var(--u)*9);text-align:center;margin:auto 0;line-height:1.05;transition:transform .2s,opacity .2s}",
      ".g-word.got{transform:scale(1.08);color:#8ef0ad}.g-word.skip{opacity:.3}",
      ".g-bar{height:calc(var(--u)*.6);border-radius:99px;background:rgba(255,255,255,.12);overflow:hidden;margin-top:calc(var(--u)*1.4)}",
      ".g-bar i{display:block;height:100%;background:var(--a);transition:width 1s linear}",
      ".g-count{font-size:calc(var(--u)*2.6);font-weight:600;font-variant-numeric:tabular-nums}",
      ".g-list{columns:3;font-size:calc(var(--u)*1.4);margin-top:calc(var(--u)*2);line-height:1.7}",
      ".g-list .y{color:#8ef0ad}.g-list .n{color:var(--faint);text-decoration:line-through}",
      ".g-wyr{display:flex;gap:calc(var(--u)*2.4);margin-top:calc(var(--u)*4);align-items:stretch}",
      ".g-side{flex:1;border-radius:calc(var(--u)*2);padding:calc(var(--u)*3);background:rgba(255,255,255,.08);border:1px solid rgba(255,255,255,.12);font-family:var(--serif);font-size:calc(var(--u)*3);line-height:1.2;display:flex;flex-direction:column;justify-content:center;min-height:calc(var(--u)*22)}",
      ".g-side small{font-family:var(--sans);font-size:calc(var(--u)*1.2);letter-spacing:.14em;text-transform:uppercase;color:var(--faint);margin-bottom:calc(var(--u)*1.2)}",
      ".g-or{align-self:center;font-family:var(--serif);font-size:calc(var(--u)*2.4);color:var(--soft)}",
      ".g-cd{text-align:center;font-size:calc(var(--u)*2);margin-top:calc(var(--u)*3);min-height:1.4em;color:var(--soft)}",
      ".g-grid{display:grid;grid-template-columns:repeat(var(--cols),calc(var(--u)*8.4));gap:calc(var(--u)*1.2);margin:calc(var(--u)*1) auto 0}",
      ".g-mc{aspect-ratio:1;border-radius:calc(var(--u)*1.1);background:linear-gradient(145deg,rgba(255,255,255,.16),rgba(255,255,255,.05));border:2px solid rgba(255,255,255,.1);display:flex;align-items:center;justify-content:center;font-size:calc(var(--u)*3.8);transition:transform .2s,background .2s}",
      ".g-mc span{opacity:0;transition:opacity .2s}",
      ".g-mc.up span,.g-mc.done span{opacity:1}",
      ".g-mc.up{background:rgba(255,255,255,.24)}",
      ".g-mc.done{background:rgba(70,190,110,.28);border-color:rgba(142,240,173,.5)}",
      ".g-mc.focus{border-color:#fff;transform:scale(1.08)}"
    ].join("\n");
    document.head.appendChild(css);
    root = el("div", "games");
    root.innerHTML = '<div class="sky" style="position:absolute"><div class="orb o1"></div><div class="orb o2"></div><div class="orb o3"></div></div><div class="shade"></div><div class="wrap"></div>';
    document.body.appendChild(root);
  }
  function page() {
    var w = root.querySelector(".wrap"); w.innerHTML = "";
    scoreboard();
    return w;
  }
  function foot(w, items) { var f = el("div", "g-foot"); items.forEach(function (x) { var s = el("span"); s.innerHTML = '<span class="key">' + x[0] + "</span>" + x[1]; f.appendChild(s); }); w.appendChild(f); }

  // ---------------- Hub ----------------
  function hub(i) {
    clearTimers();
    view = { kind: "hub", i: i || 0 };
    var w = page();
    w.appendChild(el("div", "g-title", "Game night"));
    w.appendChild(el("div", "g-sub", GN.on ? "Game night is on. Points add up across Trivia, Name That Tune and Back to the TV." : "Phones stay in pockets. Pass the remote."));
    var row = el("div", "g-hub");
    GAMES.forEach(function (g) {
      var c = el("div", "g-card");
      c.appendChild(el("div", "gl", g.glyph)); c.appendChild(el("div", "nm", g.name)); c.appendChild(el("div", "ds", g.desc)); c.appendChild(el("div", "wh", g.who));
      row.appendChild(c);
    });
    w.appendChild(row);
    foot(w, [["▲▼◀▶", "choose"], ["OK", "play"], ["Back", "home"]]);
    drawHub();
  }
  function drawHub() {
    var c = root.querySelectorAll(".g-card");
    for (var i = 0; i < c.length; i++) { c[i].classList.toggle("focus", i === view.i); c[i].classList.toggle("lit", GAMES[i].id === "night" && GN.on); }
    var nc = c[GAMES.length - 1];
    if (nc && GN.on) { nc.querySelector(".wh").textContent = "On · see the scoreboard"; }
  }

  // A row of choices (team count, category…) before a game starts.
  function chooser(title, sub, options, start, then) {
    clearTimers();
    view = { kind: "choose", i: start || 0, options: options, then: then };
    var w = page();
    w.appendChild(el("div", "g-title", title));
    w.appendChild(el("div", "g-sub", sub));
    var row = el("div", "g-pickrow");
    options.forEach(function (o) { row.appendChild(el("div", "g-pill", o)); });
    w.appendChild(row);
    foot(w, [["◀ ▶", "choose"], ["OK", "start"], ["Back", "games"]]);
    drawChooser();
  }
  function drawChooser() { var p = root.querySelectorAll(".g-pill"); for (var i = 0; i < p.length; i++) p[i].classList.toggle("focus", i === view.i); }

  // ---------------- Game night: team names, a running scoreboard, background music ----------------
  var TEAM_NAMES = ["Team Mitten", "Team Coney", "Team Cherry", "Team Lighthouse"];
  var GN = store("night") || { on: false, n: 2, names: TEAM_NAMES.slice(0, 2), scores: [0, 0], turn: 0 };
  function saveGN() { store("night", GN); }
  function teamName(i, count) { return GN.on ? GN.names[i] : count > 1 ? "Team " + (i + 1) : "Score"; }
  function addPoints(team, pts) { if (!GN.on || !pts) return; GN.scores[team] = (GN.scores[team] || 0) + pts; saveGN(); scoreboard(); }
  var ourMusic = false;
  function nightMusic(on) {
    if (!window.Music) return;
    if (on && GN.on) { Music.play("indiepop", 0.22); ourMusic = true; }
    else if (!on && ourMusic) { Music.stop(); ourMusic = false; }
  }
  /** The game night scores in the corner of every games screen. */
  function scoreboard() {
    var old = root && root.querySelector(".g-board"); if (old) old.remove();
    if (!GN.on || !root) return;
    var b = el("div", "g-board");
    GN.names.forEach(function (nm, i) { b.appendChild(el("span", null, nm.replace("Team ", "") + " " + GN.scores[i])); });
    root.appendChild(b);
  }
  function nightOpen() {
    clearTimers();
    if (!GN.on) {
      return chooser("Game night", "Pick how many teams. Scores carry across Trivia, Name That Tune and Back to the TV until you end the night. Upbeat music plays in the background.",
        ["2 teams", "3 teams", "4 teams"], 0, function (i) {
          GN = { on: true, n: i + 2, names: TEAM_NAMES.slice(0, i + 2), scores: new Array(i + 2).fill(0), turn: 0 }; saveGN(); nightMusic(true); nightBoard();
        });
    }
    nightBoard();
  }
  function nightBoard(sel) {
    view = { kind: "nightboard", sel: sel || 0 };
    var w = page();
    w.appendChild(el("div", "g-title", "Game night scoreboard"));
    w.appendChild(el("div", "g-sub", "Points add up as you play. Fix a score here if the room votes on it."));
    GN.names.forEach(function (nm, i) { var r = el("div", "g-sbrow"); r.appendChild(el("span", null, nm)); r.appendChild(el("span", "pts", String(GN.scores[i]))); w.appendChild(r); });
    var end = el("div", "g-sbrow"); end.appendChild(el("span", null, "End game night and crown the winner")); w.appendChild(end);
    foot(w, [["▲▼", "choose"], ["◀ ▶", "minus / plus a point"], ["OK", "end night"], ["Back", "games"]]);
    nightMark();
  }
  function nightMark() { var r = root.querySelectorAll(".g-sbrow"); for (var i = 0; i < r.length; i++) r[i].classList.toggle("focus", i === view.sel); }
  function nightKey(k) {
    var v = view, n = GN.names.length;
    if (k === "up") v.sel = Math.max(0, v.sel - 1);
    else if (k === "down") v.sel = Math.min(n, v.sel + 1);
    else if ((k === "left" || k === "right") && v.sel < n) { GN.scores[v.sel] = Math.max(0, GN.scores[v.sel] + (k === "left" ? -1 : 1)); saveGN(); return nightBoard(v.sel); }
    else if (k === "ok" && v.sel === n) {
      var best = Math.max.apply(null, GN.scores), winners = GN.names.filter(function (_, i) { return GN.scores[i] === best; }), w = page();
      w.appendChild(el("div", "g-title", winners.length > 1 ? "A tie between " + winners.join(" and ") + "!" : winners[0] + " takes game night!"));
      w.appendChild(el("div", "g-sub", GN.names.map(function (nm, i) { return nm + ": " + GN.scores[i]; }).join("   ·   ")));
      foot(w, [["Back", "games"]]);
      GN.on = false; saveGN(); nightMusic(false);
      if (window.Seasons && Seasons.celebrate) Seasons.celebrate();
      view = { kind: "end", again: function () { hub(lastHub); } };
      return;
    }
    nightMark();
  }

  // ---------------- Trivia ----------------
  function triviaStart(teams) {
    var qs = draw("trivia", TRIVIA.length, 10).map(function (n) {
      var q = TRIVIA[n], order = shuffle([0, 1, 2, 3]);
      return { cat: q[0], text: q[1], opts: order.map(function (k) { return q[2][k]; }), right: order.indexOf(0), expl: q[3] };
    });
    view = { kind: "trivia", teams: teams, scores: new Array(teams).fill(0), qs: qs, n: 0, sel: 0, answered: false };
    triviaDraw();
  }
  function triviaDraw() {
    var v = view, q = v.qs[v.n], w = page();
    var head = el("div", "g-head");
    head.appendChild(el("div", "g-chip", "Question " + (v.n + 1) + " of " + v.qs.length + " · " + q.cat));
    var sc = el("div", "g-score");
    for (var t = 0; t < v.teams; t++) sc.appendChild(el("div", "g-team" + (v.teams > 1 && t === v.n % v.teams ? " on" : ""), teamName(t, v.teams) + ": " + v.scores[t]));
    head.appendChild(sc); w.appendChild(head);
    if (v.teams > 1) w.appendChild(el("div", "g-sub", teamName(v.n % v.teams, v.teams) + ", this one's yours."));
    w.appendChild(el("div", "g-big", q.text));
    var grid = el("div", "g-opts");
    q.opts.forEach(function (o, i) { var d = el("div", "g-opt"); d.innerHTML = "<b>" + "ABCD"[i] + "</b>"; d.appendChild(document.createTextNode(o)); grid.appendChild(d); });
    w.appendChild(grid);
    w.appendChild(el("div", "g-expl"));
    foot(w, [["▲▼◀▶", "choose"], ["OK", "lock it in"], ["Back", "games"]]);
    triviaMark();
  }
  function triviaMark() {
    var v = view, q = v.qs[v.n], o = root.querySelectorAll(".g-opt");
    for (var i = 0; i < o.length; i++) {
      o[i].classList.toggle("focus", !v.answered && i === v.sel);
      o[i].classList.toggle("right", v.answered && i === q.right);
      o[i].classList.toggle("wrong", v.answered && i === v.sel && i !== q.right);
    }
  }
  function triviaKey(k) {
    var v = view;
    if (!v.answered) {
      if (k === "left" && v.sel % 2) v.sel--;
      else if (k === "right" && v.sel % 2 === 0) v.sel++;
      else if (k === "up" && v.sel > 1) v.sel -= 2;
      else if (k === "down" && v.sel < 2) v.sel += 2;
      else if (k === "ok") {
        v.answered = true;
        var q = v.qs[v.n], ok = v.sel === q.right;
        if (ok) { v.scores[v.n % v.teams]++; addPoints(v.n % v.teams, 1); }
        root.querySelector(".g-expl").textContent = (ok ? "Correct! " : "Not quite. The answer is \u201c" + q.opts[q.right] + ".\u201d ") + q.expl;
        var f = root.querySelector(".g-foot"); f.innerHTML = '<span><span class="key">OK</span>' + (v.n + 1 < v.qs.length ? "next question" : "see the scores") + "</span>";
      }
      return triviaMark();
    }
    if (k === "ok") { if (++v.n < v.qs.length) { v.sel = 0; v.answered = false; triviaDraw(); } else triviaEnd(); }
  }
  function triviaEnd() {
    var v = view, w = page(), best = Math.max.apply(null, v.scores), winners = [];
    v.scores.forEach(function (s, i) { if (s === best) winners.push(i + 1); });
    view = { kind: "end", again: function () { triviaStart(v.teams); } };
    w.appendChild(el("div", "g-title", v.teams === 1 ? best + " out of " + v.qs.length + "!" : winners.length > 1 ? "It's a tie!" : teamName(winners[0] - 1, v.teams) + " wins!"));
    w.appendChild(el("div", "g-sub", v.teams === 1 ? (best >= 8 ? "Trivia royalty." : best >= 5 ? "Solid night." : "There's always the next round.") : v.scores.map(function (s, i) { return teamName(i, v.teams) + ": " + s; }).join("   ·   ")));
    foot(w, [["OK", "play again"], ["Back", "games"]]);
  }

  // ---------------- Back to the TV ----------------
  var BEHIND_SECONDS = 60;
  function behindStart(cat) {
    var list = WORDS[cat], picks = draw("words." + cat, list.length, list.length).map(function (i) { return list[i]; });
    view = { kind: "behind", cat: cat, words: picks, i: 0, left: BEHIND_SECONDS, got: [], skipped: [], ready: false };
    behindReady();
  }
  function behindReady() {
    var v = view, w = page();
    v.ready = false;
    w.appendChild(el("div", "g-chip", v.cat));
    w.appendChild(el("div", "g-title", "Guesser: sit with your back to the TV."));
    w.appendChild(el("div", "g-sub", "Everyone else: describe or act out the word on screen without saying it. Whoever holds the remote presses OK for a correct guess and ▶ to skip. You have " + BEHIND_SECONDS + " seconds."));
    foot(w, [["OK", "start the timer"], ["Back", "games"]]);
  }
  function behindGo() {
    var v = view, w = page();
    v.ready = true; v.left = BEHIND_SECONDS; v.got = []; v.skipped = [];
    var head = el("div", "g-head");
    head.appendChild(el("div", "g-chip", v.cat));
    var cnt = el("div", "g-count", v.left + "s"); head.appendChild(cnt);
    w.appendChild(head);
    var bar = el("div", "g-bar"), fill = el("i"); fill.style.width = "100%"; bar.appendChild(fill); w.appendChild(bar);
    w.appendChild(el("div", "g-word", v.words[v.i % v.words.length]));
    foot(w, [["OK", "got it"], ["▶", "skip"], ["Back", "stop"]]);
    (function tick() {
      later(function () {
        if (view !== v) return;
        v.left--; cnt.textContent = v.left + "s"; fill.style.width = (v.left / BEHIND_SECONDS * 100) + "%";
        if (v.left <= 0) return behindEnd();
        tick();
      }, 1000);
    })();
  }
  function behindNext(got) {
    var v = view, word = v.words[v.i % v.words.length], wEl = root.querySelector(".g-word");
    (got ? v.got : v.skipped).push(word);
    wEl.classList.add(got ? "got" : "skip");
    v.i++;
    later(function () { if (view !== v) return; wEl.classList.remove("got", "skip"); wEl.textContent = v.words[v.i % v.words.length]; }, 280);
  }
  function behindEnd() {
    var v = view, w = page();
    clearTimers();
    v.ready = false; v.done = true;
    w.appendChild(el("div", "g-title", v.got.length + (v.got.length === 1 ? " word" : " words") + "!"));
    if (GN.on) { addPoints(GN.turn, v.got.length); w.appendChild(el("div", "g-sub", GN.names[GN.turn] + " +" + v.got.length + ". Next up: " + GN.names[(GN.turn + 1) % GN.names.length] + ".")); GN.turn = (GN.turn + 1) % GN.names.length; saveGN(); }
    else w.appendChild(el("div", "g-sub", "Hand the remote over. Next guesser, turn around."));
    var list = el("div", "g-list");
    v.got.forEach(function (x) { list.appendChild(el("div", "y", x)); });
    v.skipped.forEach(function (x) { list.appendChild(el("div", "n", x)); });
    w.appendChild(list);
    foot(w, [["OK", "next guesser"], ["Back", "games"]]);
  }
  function behindKey(k) {
    var v = view;
    if (v.done) { if (k === "ok") { v.done = false; behindReady(); } return; }
    if (!v.ready) { if (k === "ok") behindGo(); return; }
    if (k === "ok") behindNext(true); else if (k === "right") behindNext(false);
  }

  // ---------------- Would You Rather ----------------
  function wyrStart() { view = { kind: "wyr", order: draw("wyr", WYR.length, WYR.length), i: 0 }; wyrDraw(); }
  function wyrDraw() {
    clearTimers();
    var v = view, p = WYR[v.order[v.i % v.order.length]], w = page();
    w.appendChild(el("div", "g-title", "Would you rather…"));
    var row = el("div", "g-wyr");
    var a = el("div", "g-side"); a.appendChild(el("small", null, "Point left")); a.appendChild(document.createTextNode(p[0]));
    var b = el("div", "g-side"); b.appendChild(el("small", null, "Point right")); b.appendChild(document.createTextNode(p[1]));
    row.appendChild(a); row.appendChild(el("div", "g-or", "or")); row.appendChild(b);
    w.appendChild(row);
    var cd = el("div", "g-cd", "Everyone decide…"); w.appendChild(cd);
    foot(w, [["▶", "next"], ["◀", "previous"], ["Back", "games"]]);
    var n = 3;
    later(function step() {
      if (view !== v) return;
      if (n > 0) { cd.textContent = n + "…"; n--; later(step, 900); }
      else cd.textContent = "Point! Now explain yourselves.";
    }, 2200);
  }
  function wyrKey(k) {
    if (k === "right" || k === "ok") { view.i++; wyrDraw(); }
    else if (k === "left") { view.i = Math.max(0, view.i - 1); wyrDraw(); }
  }

  // ---------------- Memory Match ----------------
  function memoryStart(players) {
    var pairs = 8, picks = shuffle(SYMBOLS).slice(0, pairs), cards = shuffle(picks.concat(picks)).map(function (s) { return { s: s, up: false, done: false }; });
    view = { kind: "memory", players: players, cards: cards, cols: 4, sel: 0, open: [], moves: 0, scores: [0, 0], turn: 0, busy: false };
    memoryDraw();
  }
  function memoryDraw() {
    var v = view, w = page();
    var head = el("div", "g-head");
    head.appendChild(el("div", "g-title", "Memory Match"));
    var sc = el("div", "g-score");
    if (v.players === 2) for (var p = 0; p < 2; p++) sc.appendChild(el("div", "g-team" + (p === v.turn ? " on" : ""), "Player " + (p + 1) + ": " + v.scores[p]));
    else sc.appendChild(el("div", "g-team", "Moves: " + v.moves));
    head.appendChild(sc); w.appendChild(head);
    var grid = el("div", "g-grid"); grid.style.setProperty("--cols", v.cols);
    v.cards.forEach(function (c) { var d = el("div", "g-mc"); d.appendChild(el("span", null, c.s)); grid.appendChild(d); });
    w.appendChild(grid);
    foot(w, [["▲▼◀▶", "move"], ["OK", "flip"], ["Back", "games"]]);
    memoryMark();
  }
  function memoryMark() {
    var v = view, d = root.querySelectorAll(".g-mc");
    for (var i = 0; i < d.length; i++) { d[i].classList.toggle("focus", i === v.sel); d[i].classList.toggle("up", v.cards[i].up); d[i].classList.toggle("done", v.cards[i].done); }
  }
  function memoryKey(k) {
    var v = view, n = v.cards.length, c = v.cols;
    if (v.finished) { if (k === "ok") memoryStart(v.players); return; }
    if (k === "left" && v.sel % c) v.sel--;
    else if (k === "right" && v.sel % c < c - 1) v.sel++;
    else if (k === "up" && v.sel >= c) v.sel -= c;
    else if (k === "down" && v.sel + c < n) v.sel += c;
    else if (k === "ok" && !v.busy) {
      var card = v.cards[v.sel];
      if (card.up || card.done) return;
      card.up = true; v.open.push(v.sel);
      if (v.open.length === 2) {
        v.moves++;
        var a = v.cards[v.open[0]], b = v.cards[v.open[1]];
        if (a.s === b.s) {
          a.done = b.done = true; a.up = b.up = false; v.open = []; v.scores[v.turn]++;
          if (v.cards.every(function (x) { return x.done; })) { memoryDraw(); later(memoryEnd, 700); return; }
        } else {
          v.busy = true;
          later(function () { if (view !== v) return; a.up = b.up = false; v.open = []; v.busy = false; if (v.players === 2) v.turn = 1 - v.turn; memoryDraw(); }, 1100);
        }
        return memoryDraw();
      }
    }
    memoryMark();
  }
  function memoryEnd() {
    var v = view, w = page();
    v.finished = true;
    if (v.players === 2) {
      var s = v.scores;
      w.appendChild(el("div", "g-title", s[0] === s[1] ? "It's a tie!" : "Player " + (s[0] > s[1] ? 1 : 2) + " wins!"));
      w.appendChild(el("div", "g-sub", "Player 1: " + s[0] + " pairs   ·   Player 2: " + s[1] + " pairs"));
    } else {
      var best = store("memory.best");
      if (!best || v.moves < best) store("memory.best", v.moves);
      w.appendChild(el("div", "g-title", "All pairs in " + v.moves + " moves!"));
      w.appendChild(el("div", "g-sub", !best ? "That's the record to beat." : v.moves < best ? "New record! The old one was " + best + "." : "Record: " + best + " moves."));
    }
    foot(w, [["OK", "play again"], ["Back", "games"]]);
  }

  // ---------------- A little bell synth for melodies and buzzers ----------------
  var ac = null;
  function audio() { var AC = window.AudioContext || window.webkitAudioContext; if (!AC) return null; if (!ac) ac = new AC(); if (ac.resume) ac.resume(); return ac; }
  function note(c, t, midi, len, vol) {
    var f = 440 * Math.pow(2, (midi - 69) / 12);
    [[1, "triangle", 1], [2, "sine", 0.25], [3.01, "sine", 0.08]].forEach(function (h) {
      var o = c.createOscillator(), g = c.createGain();
      o.type = h[1]; o.frequency.value = f * h[0];
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol * h[2], t + 0.015);
      g.gain.exponentialRampToValueAtTime(0.0001, t + Math.max(0.25, len * 1.6));
      o.connect(g); g.connect(c.destination); o.start(t); o.stop(t + len * 1.6 + 0.1);
    });
  }
  /** Plays [[midi, beats], ...]; returns the length in seconds. */
  function playMelody(notes, beat, vol) {
    var c = audio(); if (!c) return 0;
    var t = c.currentTime + 0.08, start = t;
    notes.forEach(function (n) { note(c, t, n[0], n[1] * beat, vol || 0.16); t += n[1] * beat; });
    if (window.Music && Music.duck) { Music.duck(true); later(function () { Music.duck(false); }, (t - start) * 1000 + 600); }
    return t - start;
  }
  function buzzer() {
    var c = audio(); if (!c) return;
    var o = c.createOscillator(), g = c.createGain(), t = c.currentTime;
    o.type = "sawtooth"; o.frequency.setValueAtTime(140, t); o.frequency.linearRampToValueAtTime(110, t + 0.9);
    g.gain.setValueAtTime(0.18, t); g.gain.exponentialRampToValueAtTime(0.001, t + 1);
    o.connect(g); g.connect(c.destination); o.start(t); o.stop(t + 1.05);
  }
  function ding() { var c = audio(); if (c) { note(c, c.currentTime + 0.01, 84, 0.3, 0.12); note(c, c.currentTime + 0.12, 88, 0.4, 0.12); } }

  // ---------------- Name That Tune (all melodies are public domain) ----------------
  var TUNES = [
    ["Twinkle, Twinkle, Little Star", [[60,1],[60,1],[67,1],[67,1],[69,1],[69,1],[67,2],[65,1],[65,1],[64,1],[64,1],[62,1],[62,1],[60,2]]],
    ["Happy Birthday to You", [[67,.75],[67,.25],[69,1],[67,1],[72,1],[71,2],[67,.75],[67,.25],[69,1],[67,1],[74,1],[72,2]]],
    ["Mary Had a Little Lamb", [[64,1],[62,1],[60,1],[62,1],[64,1],[64,1],[64,2],[62,1],[62,1],[62,2],[64,1],[67,1],[67,2]]],
    ["Row, Row, Row Your Boat", [[60,1],[60,1],[60,.75],[62,.25],[64,1],[64,.75],[62,.25],[64,.75],[65,.25],[67,2]]],
    ["Ode to Joy", [[64,1],[64,1],[65,1],[67,1],[67,1],[65,1],[64,1],[62,1],[60,1],[60,1],[62,1],[64,1],[64,1.5],[62,.5],[62,2]]],
    ["Jingle Bells", [[76,1],[76,1],[76,2],[76,1],[76,1],[76,2],[76,1],[79,1],[72,1.5],[74,.5],[76,4]]],
    ["London Bridge Is Falling Down", [[67,1.5],[69,.5],[67,1],[65,1],[64,1],[65,1],[67,2],[62,1],[64,1],[65,2],[64,1],[65,1],[67,2]]],
    ["Old MacDonald Had a Farm", [[60,1],[60,1],[60,1],[55,1],[57,1],[57,1],[55,2],[64,1],[64,1],[62,1],[62,1],[60,2]]],
    ["When the Saints Go Marching In", [[60,1],[64,1],[65,1],[67,4],[60,1],[64,1],[65,1],[67,4],[60,1],[64,1],[65,1],[67,2],[64,2],[60,2],[64,2],[62,4]]],
    ["Frère Jacques", [[60,1],[62,1],[64,1],[60,1],[60,1],[62,1],[64,1],[60,1],[64,1],[65,1],[67,2],[64,1],[65,1],[67,2]]],
    ["Deck the Halls", [[67,1.5],[65,.5],[64,1],[62,1],[60,1],[62,1],[64,1],[60,1],[62,.5],[64,.5],[65,.5],[62,.5],[64,1.5],[62,.5],[60,1],[59,1],[60,2]]],
    ["We Wish You a Merry Christmas", [[55,1],[60,1],[60,.5],[62,.5],[60,.5],[59,.5],[57,1],[57,1],[57,1],[62,1],[62,.5],[64,.5],[62,.5],[60,.5],[59,1],[55,1]]],
    ["Auld Lang Syne", [[55,1],[60,1.5],[60,.5],[60,1],[64,1],[62,1.5],[60,.5],[62,1],[64,1],[60,1.5],[60,.5],[64,1],[67,1],[69,3]]],
    ["Silent Night", [[67,1.5],[69,.5],[67,1],[64,3],[67,1.5],[69,.5],[67,1],[64,3],[74,2],[74,1],[71,3],[72,2],[72,1],[67,3]]],
    ["Joy to the World", [[72,1],[71,.75],[69,.25],[67,1.5],[65,.5],[64,1],[62,1],[60,2]]],
    ["Take Me Out to the Ball Game", [[72,2],[69,1],[67,1],[64,1],[67,2],[62,3],[72,2],[69,1],[67,1],[64,1],[67,5]]],
    ["Camptown Races", [[67,1],[67,1],[64,1],[67,1],[69,1],[67,1],[64,2],[64,1],[62,2],[64,1],[62,2]]],
    ["The Itsy Bitsy Spider", [[55,1],[60,1],[60,1],[60,1],[62,1],[64,1.5],[64,1],[64,1],[62,1],[60,1],[62,1],[64,1],[60,2]]]
  ];
  function tuneStart(teams) {
    var qs = draw("tunes", TUNES.length, 8).map(function (n) {
      var others = shuffle(TUNES.map(function (_, i) { return i; }).filter(function (i) { return i !== n; })).slice(0, 3);
      var opts = shuffle([n].concat(others));
      return { tune: n, opts: opts.map(function (i) { return TUNES[i][0]; }), right: opts.indexOf(n) };
    });
    view = { kind: "tune", teams: teams, scores: new Array(teams).fill(0), qs: qs, n: 0, sel: 0, answered: false };
    tuneDraw();
  }
  function tuneDraw() {
    var v = view, q = v.qs[v.n], w = page();
    var head = el("div", "g-head");
    head.appendChild(el("div", "g-chip", "Tune " + (v.n + 1) + " of " + v.qs.length));
    var sc = el("div", "g-score");
    for (var t = 0; t < v.teams; t++) sc.appendChild(el("div", "g-team" + (v.teams > 1 && t === v.n % v.teams ? " on" : ""), teamName(t, v.teams) + ": " + v.scores[t]));
    head.appendChild(sc); w.appendChild(head);
    w.appendChild(el("div", "g-big", v.teams > 1 ? teamName(v.n % v.teams, v.teams) + ", name that tune!" : "Name that tune!"));
    var grid = el("div", "g-opts");
    q.opts.forEach(function (o, i) { var d = el("div", "g-opt"); d.innerHTML = "<b>" + "ABCD"[i] + "</b>"; d.appendChild(document.createTextNode(o)); grid.appendChild(d); });
    w.appendChild(grid);
    w.appendChild(el("div", "g-expl", "Listen…"));
    foot(w, [["▲▼◀▶", "choose"], ["OK", "lock it in"], ["☰", "hear it again"], ["Back", "games"]]);
    triviaMarkFor(v, q);
    var len = playMelody(TUNES[q.tune][1], 0.34);
    later(function () { if (view === v && !v.answered) root.querySelector(".g-expl").textContent = "Which one was it?"; }, len * 1000);
  }
  function triviaMarkFor(v, q) {
    var o = root.querySelectorAll(".g-opt");
    for (var i = 0; i < o.length; i++) {
      o[i].classList.toggle("focus", !v.answered && i === v.sel);
      o[i].classList.toggle("right", v.answered && i === q.right);
      o[i].classList.toggle("wrong", v.answered && i === v.sel && i !== q.right);
    }
  }
  function tuneKey(k) {
    var v = view, q = v.qs[v.n];
    if (k === "menu") { playMelody(TUNES[q.tune][1], 0.34); return; }
    if (!v.answered) {
      if (k === "left" && v.sel % 2) v.sel--;
      else if (k === "right" && v.sel % 2 === 0) v.sel++;
      else if (k === "up" && v.sel > 1) v.sel -= 2;
      else if (k === "down" && v.sel < 2) v.sel += 2;
      else if (k === "ok") {
        v.answered = true;
        var ok = v.sel === q.right;
        if (ok) { v.scores[v.n % v.teams]++; addPoints(v.n % v.teams, 1); ding(); }
        root.querySelector(".g-expl").textContent = ok ? "You got it! Sing it together." : "It was \u201c" + q.opts[q.right] + ".\u201d Sing it together.";
        var f = root.querySelector(".g-foot"); f.innerHTML = '<span><span class="key">OK</span>' + (v.n + 1 < v.qs.length ? "next tune" : "see the scores") + '</span><span><span class="key">☰</span>hear it again</span>';
      }
      return triviaMarkFor(v, q);
    }
    if (k === "ok") {
      if (++v.n < v.qs.length) { v.sel = 0; v.answered = false; tuneDraw(); }
      else {
        var best = Math.max.apply(null, v.scores), winners = [], w = page(), teams = v.teams, scores = v.scores, total = v.qs.length;
        scores.forEach(function (x, i) { if (x === best) winners.push(i); });
        view = { kind: "end", again: function () { tuneStart(teams); } };
        w.appendChild(el("div", "g-title", teams === 1 ? best + " out of " + total + "!" : winners.length > 1 ? "It's a tie!" : teamName(winners[0], teams) + " wins!"));
        w.appendChild(el("div", "g-sub", teams === 1 ? "Good ears." : scores.map(function (x, i) { return teamName(i, teams) + ": " + x; }).join("   ·   ")));
        foot(w, [["OK", "play again"], ["Back", "games"]]);
      }
    }
  }

  // ---------------- Bingo caller ----------------
  function bingoStart() {
    var pool = shuffle(Array.apply(null, { length: 75 }).map(function (_, i) { return i + 1; }));
    view = { kind: "bingo", pool: pool, called: [] };
    bingoDraw();
  }
  function letter(n) { return "BINGO"[Math.floor((n - 1) / 15)]; }
  function bingoDraw() {
    var v = view, w = page(), last = v.called[v.called.length - 1];
    w.appendChild(el("div", "g-chip", v.called.length ? "Called " + v.called.length + " of 75" : "Bingo"));
    var ball = el("div", "g-ball");
    if (last) { ball.innerHTML = "<b>" + letter(last) + "</b>" + last; } else ball.textContent = "Ready?";
    w.appendChild(ball);
    if (!last) w.appendChild(el("div", "g-sub", "Everyone needs a card: a 5×5 grid with B 1–15, I 16–30, N 31–45 (free middle), G 46–60, O 61–75. Draw your own on paper; it's half the fun."));
    var g = el("div", "g-bgrid");
    "BINGO".split("").forEach(function (L, r) {
      g.appendChild(el("div", "h", L));
      for (var c = 1; c <= 15; c++) { var n = r * 15 + c; g.appendChild(el("div", v.called.indexOf(n) >= 0 ? "on" : "", String(n))); }
    });
    w.appendChild(g);
    foot(w, [["OK", v.called.length ? "next number" : "call the first number"], ["◀", "undo"], ["Back", "games"]]);
  }
  function bingoKey(k) {
    var v = view;
    if (k === "ok" && v.pool.length) { v.called.push(v.pool.pop()); ding(); bingoDraw(); }
    else if (k === "left" && v.called.length) { v.pool.push(v.called.pop()); bingoDraw(); }
  }

  // ---------------- Hot Potato ----------------
  var POTATO = [
    "Name 3 things you'd find in a kitchen junk drawer", "Name 3 Michigan cities", "Name 3 things that are cold", "Name 3 board games",
    "Name 3 animals that live on a farm", "Name 3 pizza toppings", "Name 3 things you pack for a beach trip", "Name 3 Christmas songs",
    "Name 3 things that have wheels", "Name 3 breakfast foods", "Name 3 things in a classroom", "Name 3 sports played with a ball",
    "Name 3 things that are red", "Name 3 superheroes", "Name 3 desserts", "Name 3 things you do on a snow day",
    "Name 3 musical instruments", "Name 3 things in a hardware store", "Name 3 jobs that wear a uniform", "Name 3 things that are sticky",
    "Name 3 things you'd see at a lake", "Name 3 words that rhyme with 'cat'", "Name 3 fruits", "Name 3 things that make noise at night",
    "Say something nice about the person on your left", "Name 3 famous Detroit things", "Name 3 things in a toolbox", "Name 3 things that fly"
  ];
  function potatoStart() { view = { kind: "potato", order: draw("potato", POTATO.length, POTATO.length), i: 0, phase: "ready" }; potatoDraw(); }
  function potatoDraw() {
    clearTimers();
    var v = view, w = page();
    if (v.phase === "ready") {
      w.appendChild(el("div", "g-title", "Hot Potato"));
      w.appendChild(el("div", "g-sub", "Grab something soft (a pillow, a stuffed animal, an actual potato). When the music starts, pass it around. When the buzzer goes, whoever's holding it has 10 seconds to answer."));
      foot(w, [["OK", "start the music"], ["Back", "games"]]);
    } else if (v.phase === "passing") {
      w.appendChild(el("div", "g-title", "Pass it! Pass it!"));
      w.appendChild(el("div", "g-word", "♪ ♫ ♪"));
      foot(w, [["Back", "stop"]]);
      var stopAt = Date.now() + (12 + Math.random() * 25) * 1000;
      (function loop() {
        if (view !== v || v.phase !== "passing") return;
        if (Date.now() >= stopAt) { v.phase = "buzz"; buzzer(); return potatoDraw(); }
        var t = TUNES[Math.floor(Math.random() * TUNES.length)][1].slice(0, 8);
        var len = playMelody(t, 0.16, 0.12);
        later(loop, Math.min(len * 1000, stopAt - Date.now() + 50));
      })();
    } else {
      w.appendChild(el("div", "g-chip", "Whoever's holding it…"));
      var big = el("div", "g-big g-buzz", POTATO[v.order[v.i % v.order.length]]); w.appendChild(big);
      var cd = el("div", "g-cd", "10"); w.appendChild(cd);
      foot(w, [["OK", "next round"], ["Back", "games"]]);
      var n = 10;
      (function tick() { later(function () { if (view !== v) return; n--; cd.textContent = n > 0 ? String(n) : "Time!"; if (n > 0) tick(); else buzzer(); }, 1000); })();
    }
  }
  function potatoKey(k) {
    var v = view;
    if (k !== "ok") return;
    if (v.phase === "ready") { v.phase = "passing"; potatoDraw(); }
    else if (v.phase === "buzz") { v.i++; v.phase = "passing"; potatoDraw(); }
  }

  // ---------------- Routing ----------------
  function openGame(id) {
    if (id === "trivia" && GN.on) return triviaStart(GN.names.length);
    if (id === "trivia") chooser("Trivia Night", "How many teams? Ten questions per game. Teams take turns.", ["1 team", "2 teams", "3 teams", "4 teams"], (store("teams") || 2) - 1, function (i) { store("teams", i + 1); triviaStart(i + 1); });
    else if (id === "behind") { var cats = Object.keys(WORDS); chooser("Back to the TV", "Pick a category.", cats, 0, function (i) { behindStart(cats[i]); }); }
    else if (id === "wyr") wyrStart();
    else if (id === "memory") chooser("Memory Match", "Play together, or take turns and keep score?", ["Together", "2 players"], 0, function (i) { memoryStart(i + 1); });
    else if (id === "tune") { if (GN.on) tuneStart(GN.names.length); else chooser("Name That Tune", "How many teams? Eight tunes per game, all old classics.", ["1 team", "2 teams", "3 teams", "4 teams"], (store("teams") || 2) - 1, function (i) { store("teams", i + 1); tuneStart(i + 1); }); }
    else if (id === "bingo") bingoStart();
    else if (id === "potato") potatoStart();
    else if (id === "night") nightOpen();
  }

  function key(k) {
    if (!view) return false;
    if (k === "menu" && view.kind === "tune") { tuneKey(k); return true; }
    if (k === "back" || k === "menu") {
      if (view.kind === "hub") { close(); return false; }
      hub(lastHub);
      return true;
    }
    if (view.kind === "hub") {
      if (k === "left") view.i = Math.max(0, view.i - 1);
      else if (k === "right") view.i = Math.min(GAMES.length - 1, view.i + 1);
      else if (k === "up" && view.i >= 4) view.i -= 4;
      else if (k === "down" && view.i + 4 < GAMES.length) view.i += 4;
      else if (k === "ok") { lastHub = view.i; openGame(GAMES[view.i].id); return true; }
      drawHub(); return true;
    }
    if (view.kind === "choose") {
      if (k === "left") view.i = Math.max(0, view.i - 1);
      else if (k === "right") view.i = Math.min(view.options.length - 1, view.i + 1);
      else if (k === "ok") { view.then(view.i); return true; }
      drawChooser(); return true;
    }
    if (view.kind === "end") { if (k === "ok") view.again(); return true; }
    if (view.kind === "trivia") triviaKey(k);
    else if (view.kind === "behind") behindKey(k);
    else if (view.kind === "wyr") wyrKey(k);
    else if (view.kind === "memory") memoryKey(k);
    else if (view.kind === "tune") tuneKey(k);
    else if (view.kind === "bingo") bingoKey(k);
    else if (view.kind === "potato") potatoKey(k);
    else if (view.kind === "nightboard") nightKey(k);
    return true;
  }
  var lastHub = 0;

  function open(exitCallback) { ensureRoot(); onExit = exitCallback; root.classList.add("on"); hub(lastHub); nightMusic(true); }
  function close() { clearTimers(); view = null; nightMusic(false); if (root) root.classList.remove("on"); if (onExit) onExit(); }

  window.Games = {
    open: open, key: key, close: close,
    isOpen: function () { return !!view; },
    /** True while a timed round is running, so the idle screen doesn't cover it. */
    busy: function () { return !!view && view.kind !== "hub"; },
    nightOn: function () { return GN.on; },
    _content: { TRIVIA: TRIVIA, WORDS: WORDS, WYR: WYR }, _view: function () { return view; }
  };
})();
